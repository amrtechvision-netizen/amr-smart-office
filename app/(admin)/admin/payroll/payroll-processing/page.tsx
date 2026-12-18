"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getCompanyByCompanyId,
} from "@/services/companyService";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  getEmployeeByUid,
} from "@/services/employeeService";

import { Company } from "@/types/company";
import { Employee } from "@/types/employee";

import toast from "react-hot-toast";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

import {
  processAndSaveCompanyPayroll,
  getPayrollProcessing,
  markPayrollAsPaid,
  PayrollEmployeeResult,
} from "@/services/payrollProcessingService";

import { useAuth } from "@/context/AuthContext";

/* =========================================================
   COMPANY ID
========================================================= */

function getCurrentCompanyId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const keys = [
    "companyId",
    "currentCompanyId",
    "userCompanyId",
  ];

  for (const key of keys) {
    const value = localStorage.getItem(key);

    if (value?.trim()) {
      return value.trim().toUpperCase();
    }
  }

  return "";
}

/* =========================================================
   FORMAT MONEY
========================================================= */

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

/* =========================================================
   MONTH NAME
========================================================= */

function getMonthName(month: number) {
  return new Date(2026, month - 1, 1).toLocaleDateString(
    "en-IN",
    {
      month: "long",
    }
  );
}

/* =========================================================
   STATUS BADGE
========================================================= */

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const normalized = String(status || "").toLowerCase();

  let className =
    "border-slate-700 bg-slate-800 text-slate-300";

  if (normalized === "processed") {
    className =
      "border-green-900 bg-green-950/30 text-green-400";
  }

  if (normalized === "paid") {
    className =
      "border-cyan-900 bg-cyan-950/30 text-cyan-400";
  }

  if (normalized === "draft") {
    className =
      "border-yellow-900 bg-yellow-950/30 text-yellow-400";
  }

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${className}`}
    >
      {status || "-"}
    </span>
  );
}

/* =========================================================
   ROBUST FIRESTORE DETAIL HELPERS
   These helpers intentionally support multiple field names so
   payroll does not depend on one old schema spelling.
========================================================= */

function firstValue(
  source: any,
  keys: string[]
): any {
  for (const key of keys) {
    const value = source?.[key];
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return value;
    }
  }

  return "";
}

function displayValue(value: any): string {
  if (value === undefined || value === null || value === "") {
    return "-";
  }

  if (
    typeof value === "object" &&
    typeof value?.toDate === "function"
  ) {
    try {
      return value.toDate().toLocaleDateString("en-IN");
    } catch {
      return String(value);
    }
  }

  if (typeof value === "object") {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

function prettyLabel(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getEmployeeUAN(employee: any): string {
  return String(
    firstValue(employee, [
      "uanNumber",
      "uan",
      "UAN",
      "uanNo",
      "pfUan",
      "epfUan",
    ]) || ""
  ).trim();
}

function getCompanyDisplayName(company: any, fallback = "Company") {
  return String(
    firstValue(company, [
      "companyName",
      "name",
      "legalName",
      "registeredName",
      "businessName",
    ]) || fallback
  );
}

function normalizeFirestoreObject(
  id: string,
  data: any
): any {
  return {
    id,
    ...(data || {}),
  };
}

async function findCompanyDetailsRobust(
  companyId: string
): Promise<any | null> {
  if (!companyId) return null;

  const normalized = String(companyId).trim();

  // 1. Try the company document ID.
  try {
    const snap = await getDoc(
      doc(db, "companies", normalized)
    );

    if (snap.exists()) {
      return normalizeFirestoreObject(
        snap.id,
        snap.data()
      );
    }
  } catch (error) {
    console.warn("Company direct lookup failed:", error);
  }

  // 2. Try companyId field exactly.
  try {
    const snap = await getDocs(
      query(
        collection(db, "companies"),
        where("companyId", "==", normalized)
      )
    );

    if (!snap.empty) {
      return normalizeFirestoreObject(
        snap.docs[0].id,
        snap.docs[0].data()
      );
    }
  } catch (error) {
    console.warn("Company companyId lookup failed:", error);
  }

  // 3. Last fallback: scan companies and compare IDs case-insensitively.
  try {
    const snap = await getDocs(
      collection(db, "companies")
    );

    const found = snap.docs.find((item) => {
      const data = item.data();
      const candidate = firstValue(data, [
        "companyId",
        "id",
      ]);

      return (
        String(candidate || "")
          .trim()
          .toUpperCase() === normalized.toUpperCase()
      );
    });

    if (found) {
      return normalizeFirestoreObject(
        found.id,
        found.data()
      );
    }
  } catch (error) {
    console.warn("Company fallback lookup failed:", error);
  }

  return null;
}

async function findEmployeeDetailsRobust(
  companyId: string,
  record: PayrollEmployeeResult
): Promise<any | null> {
  const employeeDocId = String(
    record.employeeDocId || ""
  ).trim();

  const employeeBusinessId = String(
    record.employeeId || ""
  ).trim();

  // 1. Exact employee document ID.
  if (employeeDocId) {
    try {
      const snap = await getDoc(
        doc(db, "employees", employeeDocId)
      );

      if (snap.exists()) {
        const data = snap.data();
        if (
          !companyId ||
          String(data?.companyId || "")
            .trim()
            .toUpperCase() === String(companyId).trim().toUpperCase()
        ) {
          return normalizeFirestoreObject(
            snap.id,
            data
          );
        }
      }
    } catch (error) {
      console.warn("Employee direct lookup failed:", error);
    }
  }

  // 2. Business Employee ID + company ID.
  if (employeeBusinessId) {
    try {
      const snap = await getDocs(
        query(
          collection(db, "employees"),
          where("employeeId", "==", employeeBusinessId)
        )
      );

      const match = snap.docs.find((item) => {
        const data = item.data();
        return (
          !companyId ||
          String(data?.companyId || "")
            .trim()
            .toUpperCase() === String(companyId).trim().toUpperCase()
        );
      });

      if (match) {
        return normalizeFirestoreObject(
          match.id,
          match.data()
        );
      }
    } catch (error) {
      console.warn("Employee business ID lookup failed:", error);
    }
  }

  // 3. Company employee query as a final fallback.
  if (companyId) {
    try {
      const snap = await getDocs(
        query(
          collection(db, "employees"),
          where("companyId", "==", companyId)
        )
      );

      const match = snap.docs.find((item) => {
        const data = item.data();
        const ids = [
          item.id,
          data?.employeeId,
          data?.id,
          data?.uid,
        ].map((value) =>
          String(value || "").trim().toUpperCase()
        );

        return ids.includes(employeeDocId.toUpperCase()) ||
          ids.includes(employeeBusinessId.toUpperCase());
      });

      if (match) {
        return normalizeFirestoreObject(
          match.id,
          match.data()
        );
      }
    } catch (error) {
      console.warn("Employee company fallback failed:", error);
    }
  }

  return null;
}

function DetailGrid({
  title,
  data,
  exclude = [],
}: {
  title: string;
  data: any;
  exclude?: string[];
}) {
  const excluded = new Set([
    "id",
    ...exclude,
  ]);

  const entries = Object.entries(data || {}).filter(
    ([key, value]) =>
      !excluded.has(key) &&
      value !== undefined &&
      value !== null &&
      value !== ""
  );

  if (!entries.length) return null;

  return (
    <div className="mt-5 rounded-xl border border-slate-700 bg-slate-950 p-4">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
        {title}
      </h4>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {entries.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {prettyLabel(key)}
            </p>
            <p className="mt-1 break-words text-sm font-medium text-slate-200">
              {displayValue(value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function PayrollProcessingPage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  /* =======================================================
     SALARY SLIP
  ======================================================= */

  const [
    selectedSalarySlip,
    setSelectedSalarySlip,
  ] = useState<PayrollEmployeeResult | null>(null);

  /* =======================================================
     PAYMENT
  ======================================================= */

  const [
    selectedPayment,
    setSelectedPayment,
  ] = useState<PayrollEmployeeResult | null>(null);

  const [
    payingPayrollId,
    setPayingPayrollId,
  ] = useState("");

  /* =======================================================
     COMPANY ID
  ======================================================= */

  const [
    companyId,
    setCompanyId,
  ] = useState("");
  const [companyDetails, setCompanyDetails] =
  useState<Company | null>(null);

const [employeeDetails, setEmployeeDetails] =
  useState<Employee | null>(null);

const [detailsLoading, setDetailsLoading] =
  useState(false);

  /* =======================================================
     CURRENT DATE
  ======================================================= */

  const currentDate = new Date();

  /* =======================================================
     YEAR
  ======================================================= */

  const [
    year,
    setYear,
  ] = useState(
    currentDate.getFullYear()
  );

  /* =======================================================
     MONTH
  ======================================================= */

  const [
    month,
    setMonth,
  ] = useState(
    currentDate.getMonth() + 1
  );

  /* =======================================================
     RECORDS
  ======================================================= */

  const [
    records,
    setRecords,
  ] = useState<PayrollEmployeeResult[]>([]);

  /* =======================================================
     LOADING
  ======================================================= */

  const [
    loading,
    setLoading,
  ] = useState(true);

  /* =======================================================
     PROCESSING
  ======================================================= */

  const [
    processing,
    setProcessing,
  ] = useState(false);

  /* =======================================================
     LOADED
  ======================================================= */

  const [
    loaded,
    setLoaded,
  ] = useState(false);
  /* =========================================================
   LOAD COMPANY DETAILS
========================================================= */

useEffect(() => {
  if (!companyId) {
    setCompanyDetails(null);
    return;
  }

  async function loadCompanyDetails() {
    try {
      let company: any = null;

      try {
        company = await getCompanyByCompanyId(companyId);
      } catch (error) {
        console.warn("Standard company lookup failed:", error);
      }

      const robustCompany =
        await findCompanyDetailsRobust(companyId);

      setCompanyDetails(
        (robustCompany || company || null) as Company | null
      );
    } catch (error) {
      console.error(
        "Failed to load company details:",
        error
      );

      setCompanyDetails(null);
    }
  }

  loadCompanyDetails();
}, [companyId]);

  /* =======================================================
     RESOLVE COMPANY ID
  ======================================================= */

  useEffect(() => {
    if (authLoading) {
      return;
    }

    /*
     * First preference:
     * authenticated employee companyId
     */

    const authCompanyId =
      employee?.companyId
        ?.trim()
        .toUpperCase();

    if (authCompanyId) {
      setCompanyId(authCompanyId);
      return;
    }

    /*
     * Fallback:
     * localStorage company ID
     */

    const storageCompanyId =
      getCurrentCompanyId();

    if (storageCompanyId) {
      setCompanyId(storageCompanyId);
      return;
    }

    /*
     * Nothing found
     */

    setCompanyId("");
  }, [
    employee,
    authLoading,
  ]);
  /* =========================================================
   LOAD SELECTED EMPLOYEE DETAILS
========================================================= */

async function loadEmployeeDetails(
  record: PayrollEmployeeResult
) {
  try {
    setDetailsLoading(true);

    setEmployeeDetails(null);

    let employee: any = null;

    try {
  employee = await getEmployeeByUid(
    record.employeeId
  );

  // Verify employee belongs to the current company
  if (
    employee &&
    String(employee.companyId || "").trim().toUpperCase() !==
      String(companyId).trim().toUpperCase()
  ) {
    employee = null;
  }

} catch (error) {
  console.warn("Standard employee lookup failed:", error);
}

    const robustEmployee =
      await findEmployeeDetailsRobust(
        companyId,
        record
      );

    const finalEmployee =
      robustEmployee || employee || null;

    if (finalEmployee) {
      finalEmployee.uanNumber =
        getEmployeeUAN(finalEmployee);
    }

    setEmployeeDetails(
      finalEmployee as Employee | null
    );
  } catch (error) {
    console.error(
      "Failed to load employee details:",
      error
    );

    toast.error(
      "Employee details load nahi ho payi."
    );

    setEmployeeDetails(null);
  } finally {
    setDetailsLoading(false);
  }
}

  /* =======================================================
     LOAD EXISTING PAYROLL
  ======================================================= */

  useEffect(() => {
    if (
      authLoading ||
      !companyId
    ) {
      return;
    }

    loadPayroll();
  }, [
    authLoading,
    companyId,
    year,
    month,
  ]);

  /* =======================================================
     LOAD PAYROLL
  ======================================================= */

  async function loadPayroll() {
    if (!companyId) {
      return;
    }

    try {
      setLoading(true);
      setLoaded(false);

      const existing =
        await getPayrollProcessing(
          companyId,
          year,
          month
        );

      if (
        existing?.employees &&
        Array.isArray(existing.employees)
      ) {
        setRecords(existing.employees);
        setLoaded(true);
      } else {
        setRecords([]);
        setLoaded(false);
      }
    } catch (error) {
      console.error(
        "Failed to load payroll:",
        error
      );

      toast.error(
        "Failed to load payroll"
      );

      setRecords([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     PROCESS PAYROLL
  ======================================================= */

  async function handleProcessPayroll() {
    if (!companyId) {
      toast.error(
        "Company ID not found."
      );

      return;
    }

    try {
      setProcessing(true);

      const processed =
        await processAndSaveCompanyPayroll(
          companyId,
          year,
          month
        );

      const result =
        processed.results;

      if (
        !result ||
        result.length === 0
      ) {
        toast.error(
          "No payroll records could be processed."
        );

        setRecords([]);
        setLoaded(false);

        return;
      }

      setRecords(result);
      setLoaded(true);

      toast.success(
        `Payroll processed for ${result.length} employee${
          result.length === 1
            ? ""
            : "s"
        }.`
      );
    } catch (error: any) {
      console.error(
        "Payroll processing failed:",
        error
      );

      toast.error(
        error?.message ||
          "Payroll processing failed"
      );
    } finally {
      setProcessing(false);
    }
  }

  /* =========================================================
     MARK PAYROLL AS PAID
  ========================================================= */

  async function handleMarkAsPaid(
    record: PayrollEmployeeResult
  ) {
    const employeeDocId =
      String(
        record.employeeDocId ||
          ""
      ).trim();

    if (!employeeDocId) {
      toast.error(
        "Employee payroll record ID not found."
      );

      return;
    }

    try {
      setPayingPayrollId(employeeDocId);

      await markPayrollAsPaid(
        companyId,
        year,
        month,
        employeeDocId
      );

      setRecords(
        (currentRecords) =>
          currentRecords.map(
            (item) => {
              const itemId =
                String(
                  item.employeeDocId ||
                    ""
                ).trim();

              if (
                itemId === employeeDocId
              ) {
                return {
                  ...item,
                  status: "Paid",
                };
              }

              return item;
            }
          )
      );

      toast.success(
        `${record.employeeName}'s salary marked as Paid.`
      );

      setSelectedPayment(null);
    } catch (error: any) {
      console.error(
        "Failed to mark payroll as paid:",
        error
      );

      toast.error(
        error?.message ||
          "Failed to mark salary as paid."
      );
    } finally {
      setPayingPayrollId("");
    }
  }

  /* =========================================================
     PRINT SALARY SLIP
  ========================================================= */

  function handlePrintSalarySlip() {
    if (!selectedSalarySlip) {
      toast.error("Salary slip not selected.");
      return;
    }

    // Print the already-rendered salary-slip modal instead of opening a
    // second browser window. This avoids popup blockers and keeps all
    // company/employee/UAN details exactly as displayed in the slip.
    const printElement = document.getElementById("salary-slip");

    if (!printElement) {
      toast.error("Salary slip is not ready for printing.");
      return;
    }

    // Give React/browser one paint cycle to finish the printable DOM.
    requestAnimationFrame(() => {
      try {
        window.print();
      } catch (error) {
        console.error("Failed to print salary slip:", error);
        toast.error("Unable to open print dialog.");
      }
    });
  }

/* =========================================================
   DOWNLOAD SALARY SLIP PDF
========================================================= */

async function handleDownloadSalarySlipPDF() {
  if (!selectedSalarySlip) {
    toast.error(
      "Salary slip select nahi hai."
    );

    return;
  }

  try {
    const { jsPDF } = await import(
      "jspdf"
    );

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth =
      pdf.internal.pageSize.getWidth();

    const pageHeight =
      pdf.internal.pageSize.getHeight();

    const margin = 15;

    let y = 18;

    const companyName =
      companyDetails?.companyName ||
      companyId ||
      "Company";

    const employeeName =
      employeeDetails?.fullName ||
      selectedSalarySlip.employeeName ||
      "-";

    const employeeId =
      employeeDetails?.employeeId ||
      selectedSalarySlip.employeeId ||
      "-";

    /* =====================================================
       HEADER
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(18);

    pdf.text(
      companyName,
      pageWidth / 2,
      y,
      {
        align: "center",
      }
    );

    y += 8;

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(9);

    pdf.text(
      `Salary Slip - ${getMonthName(month)} ${year}`,
      pageWidth / 2,
      y,
      {
        align: "center",
      }
    );

    y += 10;

    pdf.line(
      margin,
      y,
      pageWidth - margin,
      y
    );

    y += 8;

    /* =====================================================
       COMPANY DETAILS
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(11);

    pdf.text(
      "Company Details",
      margin,
      y
    );

    y += 7;

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(9);

    const companyLines = [
      `Company ID: ${
        companyDetails?.companyId ||
        companyId ||
        "-"
      }`,
      `Owner: ${
        companyDetails?.ownerName ||
        "-"
      }`,
      `Email: ${
        companyDetails?.email ||
        "-"
      }`,
      `Phone: ${
        companyDetails?.phone ||
        "-"
      }`,
      `GST Number: ${
        companyDetails?.gstNumber ||
        "-"
      }`,
      `Website: ${
        companyDetails?.website ||
        "-"
      }`,
      `Address: ${
        companyDetails?.address ||
        "-"
      }`,
    ];

    companyLines.forEach(
      (line) => {
        const wrapped =
          pdf.splitTextToSize(
            line,
            pageWidth -
              margin * 2
          );

        pdf.text(
          wrapped,
          margin,
          y
        );

        y +=
          5 * wrapped.length;
      }
    );

    y += 4;

    /* =====================================================
       EMPLOYEE DETAILS
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(11);

    pdf.text(
      "Employee Details",
      margin,
      y
    );

    y += 7;

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(9);

    const employeeLines = [
      `Employee Name: ${employeeName}`,
      `Employee ID: ${employeeId}`,
      `UAN: ${
        employeeDetails?.uan ||
        "-"
      }`,
      `Department: ${
        employeeDetails?.department ||
        "-"
      }`,
      `Designation: ${
        employeeDetails?.designation ||
        "-"
      }`,
      `Employment Type: ${
        employeeDetails?.employmentType ||
        "-"
      }`,
      `Joining Date: ${
        employeeDetails?.joiningDate ||
        "-"
      }`,
      `Gender: ${
        employeeDetails?.gender ||
        "-"
      }`,
      `Date of Birth: ${
        employeeDetails?.dob ||
        "-"
      }`,
      `Email: ${
        employeeDetails?.email ||
        "-"
      }`,
      `Phone: ${
        employeeDetails?.phone ||
        "-"
      }`,
      `Status: ${
        employeeDetails?.status ||
        "-"
      }`,
      `Address: ${
        employeeDetails?.address ||
        "-"
      }`,
    ];

    employeeLines.forEach(
      (line) => {
        const wrapped =
          pdf.splitTextToSize(
            line,
            pageWidth -
              margin * 2
          );

        pdf.text(
          wrapped,
          margin,
          y
        );

        y +=
          5 * wrapped.length;
      }
    );

    y += 4;

    /* =====================================================
       ATTENDANCE
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(11);

    pdf.text(
      "Attendance Summary",
      margin,
      y
    );

    y += 7;

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(9);

    const attendanceLines = [
      `Present: ${
        selectedSalarySlip.presentDays
      }`,
      `Absent: ${
        selectedSalarySlip.absentDays
      }`,
      `Weekly Off: ${
        selectedSalarySlip.weeklyOffDays
      }`,
      `Holiday: ${
        selectedSalarySlip.holidayDays
      }`,
      `Leave: ${
        selectedSalarySlip.leaveDays
      }`,
      `LOP Days: ${
        selectedSalarySlip.lopDays
      }`,
      `OT Hours: ${
  Number(selectedSalarySlip.overtimeHours || 0).toFixed(2)
}`,
`OT Amount: ${
  formatMoney(selectedSalarySlip.overtimeAmount || 0)
}`,
    ];

    attendanceLines.forEach(
      (line) => {
        pdf.text(
          line,
          margin,
          y
        );

        y += 5;
      }
    );

    y += 4;

    /* =====================================================
       SALARY DETAILS
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(11);

    pdf.text(
      "Salary Details",
      margin,
      y
    );

    y += 7;

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(9);

    const salaryLines = [
      [
        "Monthly Salary",
        formatMoney(
          selectedSalarySlip.monthlySalary
        ),
      ],
      [
        "Basic Salary",
        formatMoney(
          selectedSalarySlip.basicSalary
        ),
      ],
      [
        "HRA",
        formatMoney(
          selectedSalarySlip.hra
        ),
      ],
      [
        "DA",
        formatMoney(
          selectedSalarySlip.da
        ),
      ],
      [
        "Gross Salary",
        formatMoney(
          selectedSalarySlip.grossSalary
        ),
      ],
      [
        "LOP Deduction",
        `- ${formatMoney(
          selectedSalarySlip.lopDeduction
        )}`,
      ],
      [
  "Overtime Amount",
  `+ ${formatMoney(
    selectedSalarySlip.overtimeAmount || 0
  )}`,
],
    ];

    salaryLines.forEach(
      ([label, value]) => {
        pdf.text(
          label,
          margin,
          y
        );

        pdf.text(
          value,
          pageWidth - margin,
          y,
          {
            align: "right",
          }
        );

        y += 6;
      }
    );

    y += 3;

    /* =====================================================
       GROSS PAYABLE
    ===================================================== */

    pdf.line(
      margin,
      y,
      pageWidth - margin,
      y
    );

    y += 9;

    pdf.setFont(
      "helvetica",
      "bold"
    );

    pdf.setFontSize(13);

    pdf.text(
      "Gross Payable",
      margin,
      y
    );

    pdf.text(
      formatMoney(
        selectedSalarySlip.grossPayable
      ),
      pageWidth - margin,
      y,
      {
        align: "right",
      }
    );

    /* =====================================================
       FOOTER
    ===================================================== */

    pdf.setFont(
      "helvetica",
      "normal"
    );

    pdf.setFontSize(8);

    pdf.text(
      "This is a computer-generated salary slip.",
      pageWidth / 2,
      pageHeight - 12,
      {
        align: "center",
      }
    );

    /* =====================================================
       SAVE
    ===================================================== */

    const safeEmployeeId =
      employeeId
        .replace(
          /[^a-zA-Z0-9-_]/g,
          "_"
        );

    const fileName =
      `Salary_Slip_${safeEmployeeId}_${year}_${String(
        month
      ).padStart(2, "0")}.pdf`;

    pdf.save(fileName);

    toast.success(
      "Salary slip PDF downloaded."
    );
  } catch (error) {
    console.error(
      "Failed to generate salary slip PDF:",
      error
    );

    toast.error(
      "Salary slip PDF generate nahi ho paya."
    );
  }
}

  /* =========================================================
     SUMMARY
  ========================================================= */

  const summary = useMemo(() => {
    let grossSalary = 0;
    let lopDeduction = 0;
    let grossPayable = 0;

    let present = 0;
    let absent = 0;
    let weeklyOff = 0;
    let holiday = 0;
    let leave = 0;
    let lopDays = 0;
    let overtimeHours = 0;
let overtimeAmount = 0;

    records.forEach(
      (record) => {
        grossSalary +=
          Number(
            record.grossSalary
          ) || 0;

        lopDeduction +=
          Number(
            record.lopDeduction
          ) || 0;

        grossPayable +=
          Number(
            record.grossPayable
          ) || 0;

        present +=
          Number(
            record.presentDays
          ) || 0;

        absent +=
          Number(
            record.absentDays
          ) || 0;

        weeklyOff +=
          Number(
            record.weeklyOffDays
          ) || 0;

        holiday +=
          Number(
            record.holidayDays
          ) || 0;

        leave +=
          Number(
            record.leaveDays
          ) || 0;

        lopDays +=
          Number(
            record.lopDays
          ) || 0;
          overtimeHours +=
  Number(record.overtimeHours) || 0;

overtimeAmount +=
  Number(record.overtimeAmount) || 0;
      }
    );

    return {
      employeeCount:
        records.length,

      grossSalary,

      lopDeduction,

      grossPayable,

      present,

      absent,

      weeklyOff,

      holiday,

      leave,

      lopDays,
      overtimeHours,
overtimeAmount,
    };
  }, [records]);

  /* =========================================================
     YEARS
  ========================================================= */

  const years =
    Array.from(
      {
        length: 5,
      },
      (_, index) =>
        currentDate.getFullYear() -
        2 +
        index
    );

  /* =========================================================
     AUTH LOADING
  ========================================================= */

  if (authLoading) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-slate-900 p-10 text-center">
          <div className="text-sm text-slate-400">
            Loading employee session...
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     NO EMPLOYEE
  ========================================================= */

  if (!employee && !companyId) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-red-900 bg-slate-900 p-8">
          <h1 className="text-2xl font-bold text-white">
            Payroll Processing
          </h1>

          <div className="mt-6 rounded-xl border border-red-900 bg-red-950/30 p-5">
            <p className="font-semibold text-red-400">
              Company ID not found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Current company ke liye
              companyId available nahi hai.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     NO COMPANY ID
  ========================================================= */

  if (!companyId) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-red-900 bg-slate-900 p-8">
          <h1 className="text-2xl font-bold text-white">
            Payroll Processing
          </h1>

          <div className="mt-6 rounded-xl border border-red-900 bg-red-950/30 p-5">
            <p className="font-semibold text-red-400">
              Company ID not found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Current company ke liye
              companyId available nahi hai.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <div className="space-y-6">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <h1 className="text-2xl font-bold text-white">
              Payroll Processing
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Process monthly salary using
              attendance and salary structure.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Company:{" "}
              <span className="text-slate-300">
                {companyId}
              </span>
            </p>

            {employee?.fullName && (
              <p className="mt-1 text-xs text-slate-500">
                Admin:{" "}
                <span className="text-slate-300">
                  {employee.fullName}
                </span>
              </p>
            )}

            {employee?.employeeId && (
              <p className="mt-1 text-xs text-slate-500">
                Admin ID:{" "}
                <span className="text-slate-300">
                  {employee.employeeId}
                </span>
              </p>
            )}
          </div>

          {/* MONTH / YEAR / PROCESS */}

          <div className="flex flex-wrap items-center gap-3">

            <select
              value={month}
              onChange={(event) =>
                setMonth(
                  Number(
                    event.target.value
                  )
                )
              }
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-500"
            >
              {Array.from(
                {
                  length: 12,
                },
                (_, index) => {
                  const value =
                    index + 1;

                  return (
                    <option
                      key={value}
                      value={value}
                    >
                      {getMonthName(
                        value
                      )}
                    </option>
                  );
                }
              )}
            </select>

            <select
              value={year}
              onChange={(event) =>
                setYear(
                  Number(
                    event.target.value
                  )
                )
              }
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-medium text-white outline-none focus:border-cyan-500"
            >
              {years.map(
                (value) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {value}
                  </option>
                )
              )}
            </select>

            <button
              type="button"
              onClick={
                handleProcessPayroll
              }
              disabled={
                processing ||
                loading
              }
              className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing
                ? "Processing..."
                : loaded
                ? "Reprocess Payroll"
                : "Process Payroll"}
            </button>

          </div>
        </div>
      </div>

      {/* ===================================================
          LOADING
      =================================================== */}

      {loading && (
        <div className="rounded-2xl bg-slate-900 p-10 text-center text-slate-400">
          Loading payroll...
        </div>
      )}

      {/* ===================================================
          SUMMARY
      =================================================== */}

      {!loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <SummaryCard
            title="Employees"
            value={
              summary.employeeCount
            }
            className="text-white"
          />

          <SummaryCard
            title="Gross Salary"
            value={formatMoney(
              summary.grossSalary
            )}
            className="text-cyan-400"
          />

          <SummaryCard
            title="LOP Deduction"
            value={formatMoney(
              summary.lopDeduction
            )}
            className="text-red-400"
          />
          <SummaryCard
  title="Total OT Hours"
  value={`${summary.overtimeHours.toFixed(2)} hrs`}
  className="text-yellow-400"
/>

<SummaryCard
  title="Total OT Amount"
  value={formatMoney(summary.overtimeAmount)}
  className="text-green-400"
/>

          <SummaryCard
            title="Gross Payable"
            value={formatMoney(
              summary.grossPayable
            )}
            className="text-green-400"
          />

        </div>
      )}

      {/* ===================================================
          ATTENDANCE SUMMARY
      =================================================== */}

      {!loading &&
        records.length > 0 && (
          <div className="rounded-2xl bg-slate-900 p-6">

            <h2 className="text-lg font-bold text-white">
              Attendance Summary
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">

              <MiniSummary
                title="Present"
                value={
                  summary.present
                }
                className="text-green-400"
              />

              <MiniSummary
                title="Absent"
                value={
                  summary.absent
                }
                className="text-red-400"
              />

              <MiniSummary
                title="Weekly Off"
                value={
                  summary.weeklyOff
                }
                className="text-yellow-400"
              />

              <MiniSummary
                title="Holiday"
                value={
                  summary.holiday
                }
                className="text-cyan-400"
              />

              <MiniSummary
                title="Leave"
                value={
                  summary.leave
                }
                className="text-blue-400"
              />

              <MiniSummary
                title="LOP Days"
                value={
                  summary.lopDays
                }
                className="text-orange-400"
              />

              <MiniSummary
  title="OT Hours"
  value={`${summary.overtimeHours.toFixed(2)} hrs`}
  className="text-yellow-400"
/>

<MiniSummary
  title="OT Amount"
  value={formatMoney(summary.overtimeAmount)}
  className="text-green-400"
/>

            
           </div>
          </div>
        )}

      {/* ===================================================
          NO RECORD
      =================================================== */}

      {!loading &&
        records.length === 0 && (
          <div className="rounded-2xl bg-slate-900 p-10 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-2xl">
              ₹
            </div>

            <h2 className="mt-4 text-lg font-bold text-white">
              Payroll Not Processed
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              {getMonthName(
                month
              )}{" "}
              {year} ka payroll abhi
              process nahi hua hai.
            </p>

            <button
              type="button"
              onClick={
                handleProcessPayroll
              }
              disabled={
                processing
              }
              className="mt-6 rounded-xl bg-cyan-600 px-6 py-3 text-sm font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              {processing
                ? "Processing..."
                : "Process Payroll"}
            </button>

          </div>
        )}

      {/* ===================================================
          EMPLOYEE PAYROLL TABLE
      =================================================== */}

      {!loading &&
        records.length > 0 && (
          <div className="rounded-2xl bg-slate-900 p-6">

            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">

              <div>
                <h2 className="text-xl font-bold text-white">
                  Employee Payroll
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {getMonthName(
                    month
                  )}{" "}
                  {year}
                </p>
              </div>

              <StatusBadge
                status="Processed"
              />

            </div>

            <div className="mt-6 overflow-x-auto">

              <table className="w-full min-w-[1800px] border-collapse">

                <thead>
                  <tr className="border-b border-slate-700 text-left text-xs uppercase tracking-wide text-slate-400">

                    <th className="px-4 py-4">
                      Employee
                    </th>

                    <th className="px-4 py-4">
                      Employee ID
                    </th>

                    <th className="px-4 py-4">
                      Monthly Salary
                    </th>

                    <th className="px-4 py-4">
                      Basic
                    </th>

                    <th className="px-4 py-4">
                      HRA
                    </th>

                    <th className="px-4 py-4">
                      DA
                    </th>

                    <th className="px-4 py-4">
                      Present
                    </th>

                    <th className="px-4 py-4">
                      Absent
                    </th>

                    <th className="px-4 py-4">
                      Weekly Off
                    </th>

                    <th className="px-4 py-4">
                      Holiday
                    </th>

                    <th className="px-4 py-4">
                      Leave
                    </th>

                    <th className="px-4 py-4">
                      LOP Days
                    </th>

                    <th className="px-4 py-4">
                      LOP Deduction
                    </th>

                    <th className="px-4 py-4">
  OT Hours
</th>

<th className="px-4 py-4">
  OT Amount
</th>

                    <th className="px-4 py-4">
                      Gross Payable
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-4 py-4">
                      Actions
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {records.map(
                    (record) => (
                      <tr
                        key={
                          record.employeeDocId
                        }
                        className="border-b border-slate-800 hover:bg-slate-800/50"
                      >

                        {/* EMPLOYEE */}

                        <td className="px-4 py-4">
                          <div>
                            <p className="font-semibold text-white">
                              {
                                record.employeeName
                              }
                            </p>
                          </div>
                        </td>

                        {/* BUSINESS EMPLOYEE ID */}

                        <td className="px-4 py-4">
                          <div className="inline-flex rounded-lg border border-cyan-900 bg-cyan-950/30 px-3 py-2">
                            <span className="font-bold text-cyan-400">
                              {
                                record.employeeId
                              }
                            </span>
                          </div>
                        </td>

                        {/* MONTHLY SALARY */}

                        <td className="px-4 py-4 font-semibold text-white">
                          {formatMoney(
                            record.monthlySalary
                          )}
                        </td>

                        {/* BASIC */}

                        <td className="px-4 py-4 text-slate-300">
                          {formatMoney(
                            record.basicSalary
                          )}
                        </td>

                        {/* HRA */}

                        <td className="px-4 py-4 text-slate-300">
                          {formatMoney(
                            record.hra
                          )}
                        </td>

                        {/* DA */}

                        <td className="px-4 py-4 text-slate-300">
                          {formatMoney(
                            record.da
                          )}
                        </td>

                        {/* PRESENT */}

                        <td className="px-4 py-4 text-green-400">
                          {
                            record.presentDays
                          }
                        </td>

                        {/* ABSENT */}

                        <td className="px-4 py-4 text-red-400">
                          {
                            record.absentDays
                          }
                        </td>

                        {/* WEEKLY OFF */}

                        <td className="px-4 py-4 text-yellow-400">
                          {
                            record.weeklyOffDays
                          }
                        </td>

                        {/* HOLIDAY */}

                        <td className="px-4 py-4 text-cyan-400">
                          {
                            record.holidayDays
                          }
                        </td>

                        {/* LEAVE */}

                        <td className="px-4 py-4 text-blue-400">
                          {
                            record.leaveDays
                          }
                        </td>

                        {/* LOP DAYS */}

                        <td className="px-4 py-4 font-bold text-orange-400">
                          {
                            record.lopDays
                          }
                        </td>

                        {/* LOP DEDUCTION */}

                        <td className="px-4 py-4 font-semibold text-red-400">
                          {formatMoney(
                            record.lopDeduction
                          )}
                        </td>

                        {/* OT HOURS */}

<td className="px-4 py-4 font-semibold text-yellow-400">
  {Number(record.overtimeHours || 0).toFixed(2)}
</td>

{/* OT AMOUNT */}

<td className="px-4 py-4 font-semibold text-green-400">
  {formatMoney(record.overtimeAmount || 0)}
</td>

                        {/* GROSS PAYABLE */}

                        <td className="px-4 py-4 font-bold text-green-400">
                          {formatMoney(
                            record.grossPayable
                          )}
                        </td>

                        {/* STATUS */}

                        <td className="px-4 py-4">
                          <StatusBadge
                            status={
                              record.status
                            }
                          />
                        </td>

                        {/* ACTIONS */}

                        <td className="px-4 py-4">

                          <div className="flex flex-wrap gap-2">

                            {/* SALARY SLIP */}

                            <button
                              type="button"
                              onClick={async () => {
  setSelectedSalarySlip(record);
  await loadEmployeeDetails(record);
}}
                              className="rounded-lg border border-cyan-800 bg-cyan-950/30 px-3 py-2 text-xs font-bold text-cyan-400 transition hover:bg-cyan-900/40"
                            >
                              Salary Slip
                            </button>

                            {/* PAYMENT */}

                            {String(
                              record.status || ""
                            ).toLowerCase() ===
                              "processed" && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedPayment(
                                    record
                                  )
                                }
                                className="rounded-lg border border-green-800 bg-green-950/30 px-3 py-2 text-xs font-bold text-green-400 transition hover:bg-green-900/40"
                              >
                                Pay
                              </button>
                            )}

                            {/* ALREADY PAID */}

                            {String(
                              record.status || ""
                            ).toLowerCase() ===
                              "paid" && (
                              <span className="inline-flex items-center rounded-lg border border-green-800 bg-green-950/30 px-3 py-2 text-xs font-bold text-green-400">
                                Paid
                              </span>
                            )}

                          </div>

                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>

          </div>
        )}

      {/* ===================================================
          CALCULATION INFO
      =================================================== */}

      {!loading &&
        records.length > 0 && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

            <h3 className="font-semibold text-white">
              Payroll Calculation
            </h3>

            <div className="mt-4 grid gap-3 md:grid-cols-2">

              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-xs text-slate-400">
                  Per Day Salary
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  Monthly Gross Salary ÷
                  Effective Calendar Days
                </p>
              </div>

              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-xs text-slate-400">
                  LOP Deduction
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  Per Day Salary × LOP Days
                </p>
              </div>
              <div className="rounded-xl bg-slate-800 p-4">
  <p className="text-xs text-slate-400">
    Overtime Amount
  </p>

  <p className="mt-1 text-sm text-slate-300">
    (Monthly Gross Salary ÷ 30 ÷ 6) × OT Hours
  </p>
</div>

              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-xs text-slate-400">
                  Paid Days
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  Present + Weekly Off +
                  Holiday + Approved Leave
                </p>
              </div>

              <div className="rounded-xl bg-slate-800 p-4">
                <p className="text-xs text-slate-400">
                  Gross Payable
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  Gross Salary − LOP Deduction + OT Amount
                </p>
              </div>

            </div>

            <div className="mt-4 rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">

              <p className="text-sm font-semibold text-yellow-400">
                Attendance Rule
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-400">
                Weekly Off / Holiday normally
                paid rahega. Agar existing
                attendance rules ke according
                woh Absent mein convert hua hai,
                payroll usko LOP mein count
                karega. Weekly Off ya Holiday
                par employee ne punch kiya hai
                to Present status paid rahega.
              </p>

            </div>

            <div className="mt-4 rounded-xl border border-cyan-900 bg-cyan-950/20 p-4">

              <p className="text-sm font-semibold text-cyan-400">
                Employee ID Rule
              </p>

              <p className="mt-1 text-xs leading-6 text-slate-400">
                Payroll mein Employee ID ke liye
                employee ka business ID use hota
                hai, jaise{" "}
                <span className="font-semibold text-cyan-300">
                  EPM0001
                </span>
                . Firestore document ID ko
                Employee ID ke replacement ke
                roop mein display nahi kiya jata.
              </p>

            </div>

          </div>
        )}

      {/* =========================================================
    SALARY SLIP MODAL
========================================================= */}

{selectedSalarySlip && (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 print:static print:block print:bg-white print:p-0"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setSelectedSalarySlip(null);
      }
    }}
  >
    <div
      id="salary-slip"
      className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white text-slate-900 shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:shadow-none"
    >
      {/* =====================================================
          PRINTABLE SALARY SLIP
      ===================================================== */}

      <div className="salary-slip-print p-6 sm:p-8">

        {/* ===================================================
            COMPANY HEADER
        =================================================== */}

        <div className="border-b-2 border-slate-900 pb-5">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Salary Slip
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {getCompanyDisplayName(companyDetails, companyId)}
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Payroll Salary Statement
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Salary Period
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {getMonthName(month)} {year}
              </p>

              <div className="mt-2">
                <StatusBadge
                  status={
                    selectedSalarySlip.status
                  }
                />
              </div>
            </div>

          </div>

        </div>

       
       {/* ===================================================
    COMPANY DETAILS
=================================================== */}

<div className="rounded-xl border border-slate-800 bg-slate-900 p-5">

  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">

    <div className="flex items-start gap-4">

      {/* COMPANY LOGO */}

      {companyDetails?.logo ? (
        <img
          src={companyDetails.logo}
          alt={
            companyDetails.companyName ||
            "Company Logo"
          }
          className="h-20 w-20 rounded-xl border border-slate-700 bg-white object-contain p-2"
        />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-2xl font-bold text-cyan-400">
          {(
            companyDetails?.companyName ||
            companyId ||
            "C"
          )
            .charAt(0)
            .toUpperCase()}
        </div>
      )}

      <div>

        <p className="text-xs uppercase tracking-wide text-slate-500">
          Company
        </p>

        <p className="mt-1 text-xl font-bold text-white">
          {getCompanyDisplayName(companyDetails, companyId)}
        </p>

        <p className="mt-1 text-sm text-cyan-400">
          Company ID:{" "}
          {
            companyDetails?.companyId ||
            companyId
          }
        </p>

        {companyDetails?.ownerName && (
          <p className="mt-1 text-xs text-slate-400">
            Owner:{" "}
            <span className="text-slate-300">
              {companyDetails.ownerName}
            </span>
          </p>
        )}

      </div>

    </div>

    {/* SALARY PERIOD */}

    <div className="text-left sm:text-right">

      <p className="text-xs uppercase tracking-wide text-slate-500">
        Salary Period
      </p>

      <p className="mt-1 font-semibold text-cyan-400">
        {getMonthName(month)} {year}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        Monthly Salary Slip
      </p>

    </div>

  </div>

  {/* COMPANY INFORMATION */}

  <div className="mt-6 border-t border-slate-800 pt-5">

    <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">

      <SalarySlipInfo
        label="Email"
        value={
          companyDetails?.email
        }
      />

      <SalarySlipInfo
        label="Phone"
        value={
          companyDetails?.phone
        }
      />

      <SalarySlipInfo
        label="GST Number"
        value={
          companyDetails?.gstNumber
        }
      />

      <SalarySlipInfo
        label="Website"
        value={
          companyDetails?.website
        }
      />

      <div className="sm:col-span-2">
        <SalarySlipInfo
          label="Address"
          value={
            companyDetails?.address
          }
        />
      </div>

    </div>

  </div>

  <DetailGrid
    title="Complete Company Details"
    data={companyDetails}
    exclude={[
      "logo",
    ]}
  />

</div>
{/* ===================================================
    EMPLOYEE DETAILS
=================================================== */}

<div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-5">

  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-400">
    Employee Details
  </h3>

  {detailsLoading ? (
    <div className="mt-5 rounded-xl bg-slate-800 p-5 text-center">
      <p className="text-sm text-slate-400">
        Loading employee details...
      </p>
    </div>
  ) : (
    <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">

      <SalarySlipInfo
        label="Employee Name"
        value={
          employeeDetails?.fullName ||
          selectedSalarySlip.employeeName
        }
      />

      <SalarySlipInfo
        label="Employee ID"
        value={
          employeeDetails?.employeeId ||
          selectedSalarySlip.employeeId
        }
      />

      <SalarySlipInfo
        label="UAN"
        value={
          getEmployeeUAN(employeeDetails) || "-"
        }
      />

      <SalarySlipInfo
        label="Department"
        value={
          employeeDetails?.department
        }
      />

      <SalarySlipInfo
        label="Designation"
        value={
          employeeDetails?.designation
        }
      />

      <SalarySlipInfo
        label="Employment Type"
        value={
          employeeDetails?.employmentType
        }
      />

      <SalarySlipInfo
        label="Joining Date"
        value={
          employeeDetails?.joiningDate
        }
      />

      <SalarySlipInfo
        label="Gender"
        value={
          employeeDetails?.gender
        }
      />

      <SalarySlipInfo
        label="Date of Birth"
        value={
          employeeDetails?.dob
        }
      />

      <SalarySlipInfo
        label="Email"
        value={
          employeeDetails?.email
        }
      />

      <SalarySlipInfo
        label="Phone"
        value={
          employeeDetails?.phone
        }
      />

      <SalarySlipInfo
        label="Status"
        value={
          employeeDetails?.status
        }
      />

      <div className="sm:col-span-2">
        <SalarySlipInfo
          label="Address"
          value={
            employeeDetails?.address
          }
        />
      </div>

    </div>
  )}

  {!detailsLoading && employeeDetails && (
    <DetailGrid
      title="Complete Employee Details"
      data={employeeDetails}
      exclude={[
        "photo",
      ]}
    />
  )}

</div>

        {/* ===================================================
            ATTENDANCE SUMMARY
        =================================================== */}

        <div className="mt-6">

          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Attendance Summary
          </h2>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                Present
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.presentDays ?? 0}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                Absent
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.absentDays ?? 0}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                Weekly Off
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.weeklyOffDays ?? 0}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                Holiday
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.holidayDays ?? 0}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                Leave
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.leaveDays ?? 0}
              </p>
            </div>

            <div className="rounded-lg border border-slate-300 p-3">
              <p className="text-xs text-slate-500">
                LOP Days
              </p>

              <p className="mt-1 text-lg font-bold text-slate-900">
                {selectedSalarySlip.lopDays ?? 0}
              </p>
              <div className="rounded-lg border border-slate-300 p-3">
  <p className="text-xs text-slate-500">
    OT Hours
  </p>

  <p className="mt-1 text-lg font-bold text-slate-900">
    {Number(selectedSalarySlip.overtimeHours || 0).toFixed(2)} hrs
  </p>
</div>

<div className="rounded-lg border border-slate-300 p-3">
  <p className="text-xs text-slate-500">
    OT Amount
  </p>

  <p className="mt-1 text-lg font-bold text-green-700">
    {formatMoney(selectedSalarySlip.overtimeAmount || 0)}
  </p>
</div>
            </div>

          </div>

        </div>

        {/* ===================================================
            EARNINGS
        =================================================== */}

        <div className="mt-6">

          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Earnings
          </h2>

          <div className="mt-3 overflow-hidden rounded-xl border border-slate-300">

            <div className="grid grid-cols-2 border-b border-slate-300 bg-slate-100 px-4 py-3">
              <span className="text-sm font-semibold text-slate-700">
                Component
              </span>

              <span className="text-right text-sm font-semibold text-slate-700">
                Amount
              </span>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-200 px-4 py-3">
              <span className="text-sm text-slate-700">
                Monthly Salary
              </span>

              <span className="text-right text-sm font-semibold text-slate-900">
                {formatMoney(
                  selectedSalarySlip.monthlySalary
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-200 px-4 py-3">
              <span className="text-sm text-slate-700">
                Basic Salary
              </span>

              <span className="text-right text-sm font-semibold text-slate-900">
                {formatMoney(
                  selectedSalarySlip.basicSalary
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-200 px-4 py-3">
              <span className="text-sm text-slate-700">
                HRA
              </span>

              <span className="text-right text-sm font-semibold text-slate-900">
                {formatMoney(
                  selectedSalarySlip.hra
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-200 px-4 py-3">
              <span className="text-sm text-slate-700">
                DA
              </span>

              <span className="text-right text-sm font-semibold text-slate-900">
                {formatMoney(
                  selectedSalarySlip.da
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 border-b border-slate-300 bg-slate-50 px-4 py-4">
              <span className="font-bold text-slate-900">
                Gross Salary
              </span>

              <span className="text-right font-bold text-slate-900">
                {formatMoney(
                  selectedSalarySlip.grossSalary
                )}
              </span>
            </div>

            {/* LOP */}

            <div className="grid grid-cols-2 px-4 py-4">
              <span className="font-semibold text-slate-700">
                LOP Deduction
              </span>

              <span className="text-right font-bold text-red-600">
                - {formatMoney(
                  selectedSalarySlip.lopDeduction
                )}
              </span>
              <div className="grid grid-cols-2 border-t border-slate-200 px-4 py-3">
  <span className="text-sm font-semibold text-green-700">
    Overtime Amount
  </span>

  <span className="text-right text-sm font-bold text-green-700">
    + {formatMoney(selectedSalarySlip.overtimeAmount || 0)}
  </span>
</div>
            </div>

          </div>

        </div>

        {/* ===================================================
            NET PAYABLE
        =================================================== */}

        <div className="mt-6 rounded-xl border-2 border-slate-900 p-5">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Net Salary Payable
              </p>

              <p className="mt-1 text-sm text-slate-600">
                Gross Salary − LOP Deduction + Overtime Amount
              </p>
            </div>

            <p className="text-2xl font-bold text-slate-900">
              {formatMoney(
                selectedSalarySlip.grossPayable
              )}
            </p>

          </div>

        </div>

        {/* ===================================================
            DECLARATION
        =================================================== */}

        <div className="mt-6 border-t border-slate-300 pt-5">

          <p className="text-xs leading-5 text-slate-500">
            This salary slip is generated from the processed
            payroll record for the above salary period.
            Attendance and payroll values shown here are taken
            directly from the processed payroll record.
          </p>

        </div>

        {/* ===================================================
            FOOTER
        =================================================== */}

        <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <p className="text-xs text-slate-500">
              Generated by
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-900">
              Payroll System
            </p>
          </div>

          <div className="text-left sm:text-right">
            <div className="mx-auto h-12 w-40 border-b border-slate-400 sm:ml-auto" />

            <p className="mt-2 text-xs text-slate-500">
              Authorized Signature
            </p>
          </div>

        </div>

      </div>

      {/* ===================================================
          MODAL ACTIONS
      =================================================== */}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-800 bg-slate-950 px-6 py-5 sm:flex-row sm:justify-end print:hidden">

        <button
          type="button"
          onClick={() =>
            setSelectedSalarySlip(null)
          }
          className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-bold text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          Close
        </button>
        <div className="flex flex-col gap-3 sm:flex-row">

  <button
    type="button"
    onClick={handlePrintSalarySlip}
    className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-bold text-slate-300 transition hover:bg-slate-700 hover:text-white"
  >
    Print Salary Slip
  </button>

  <button
    type="button"
    onClick={handleDownloadSalarySlipPDF}
    className="rounded-xl bg-cyan-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-cyan-700"
  >
    Download PDF
  </button>

</div>

      </div>

    </div>
  </div>
)}

      {/* ===================================================
          PAYMENT CONFIRMATION MODAL
      =================================================== */}

      {selectedPayment && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget
            ) {
              setSelectedPayment(null);
            }
          }}
        >

          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">

            {/* HEADER */}

            <div className="border-b border-slate-800 px-6 py-5">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="text-xl font-bold text-white">
                    Confirm Salary Payment
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Payroll payment confirmation
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedPayment(null)
                  }
                  disabled={
                    Boolean(payingPayrollId)
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-lg text-slate-300 hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ×
                </button>

              </div>

            </div>
            {employeeDetails?.photo && (
  <div className="mt-4 flex items-center gap-4">

    <img
      src={employeeDetails.photo}
      alt={employeeDetails.fullName}
      className="h-20 w-20 rounded-xl border border-slate-700 object-cover"
    />

    <div>
      <p className="text-lg font-bold text-white">
        {employeeDetails.fullName}
      </p>

      <p className="text-sm text-slate-400">
        {employeeDetails.designation || "-"}
      </p>

      <p className="mt-1 text-xs text-cyan-400">
        {employeeDetails.employeeId}
      </p>
    </div>

  </div>
)}

            {/* BODY */}

            <div className="p-6">

              <div className="rounded-xl border border-green-900 bg-green-950/20 p-5">

                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-950 text-xl text-green-400">
                  ₹
                </div>

                <h3 className="mt-4 text-lg font-bold text-white">
                  {selectedPayment.employeeName}
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  Employee ID:{" "}
                  <span className="font-semibold text-cyan-400">
                    {selectedPayment.employeeId}
                  </span>
                </p>

              </div>

              <div className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-5">

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    Salary Period
                  </span>

                  <span className="font-semibold text-white">
                    {getMonthName(month)} {year}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    Gross Salary
                  </span>

                  <span className="font-semibold text-white">
                    {formatMoney(
                      selectedPayment.grossSalary
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    LOP Deduction
                  </span>

                  <span className="font-semibold text-red-400">
                    -{" "}
                    {formatMoney(
                      selectedPayment.lopDeduction
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
  <span className="text-sm text-slate-400">
    Overtime Amount
  </span>

  <span className="font-semibold text-green-400">
    + {formatMoney(selectedPayment.overtimeAmount || 0)}
  </span>
</div>

                <div className="border-t border-slate-800 pt-3">

                  <div className="flex items-center justify-between">

                    <span className="font-semibold text-white">
                      Amount Payable
                    </span>

                    <span className="text-xl font-bold text-green-400">
                      {formatMoney(
                        selectedPayment.grossPayable
                      )}
                    </span>

                  </div>

                </div>

              </div>

              <div className="mt-4 rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">

                <p className="text-sm font-semibold text-yellow-400">
                  Please confirm
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-400">
                  Salary ko Paid mark karne ke
                  baad employee ka payroll
                  status Paid ho jayega.
                </p>

              </div>

            </div>

            {/* FOOTER */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-800 px-6 py-5 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() =>
                  setSelectedPayment(null)
                }
                disabled={
                  Boolean(payingPayrollId)
                }
                className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-bold text-slate-300 transition hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  handleMarkAsPaid(
                    selectedPayment
                  )
                }
                disabled={
                  Boolean(payingPayrollId)
                }
                className="rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {payingPayrollId
                  ? "Processing Payment..."
                  : "Confirm Payment"}
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

/* =========================================================
   SALARY SLIP INFO
========================================================= */

function SalarySlipInfo({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-all text-sm font-semibold text-slate-200">
        {value || "-"}
      </p>
    </div>
  );
}

/* =========================================================
   SALARY SLIP NUMBER
========================================================= */

function SalarySlipNumber({
  label,
  value,
  className,
}: {
  label: string;
  value: number | string;
  className?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-800 p-4">

      <p className="text-xs text-slate-400">
        {label}
      </p>

      <p
        className={`mt-1 text-xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  title,
  value,
  className,
}: {
  title: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {title}
      </p>

      <p
        className={`mt-2 text-2xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}

/* =========================================================
   MINI SUMMARY
========================================================= */

function MiniSummary({
  title,
  value,
  className,
}: {
  title: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-800 p-4">

      <p className="text-xs text-slate-400">
        {title}
      </p>

      <p
        className={`mt-1 text-xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}
/* =========================================================
   PRINT STYLES
========================================================= */

<style jsx global>{`
  @media print {
    @page {
      size: A4;
      margin: 12mm;
    }

    html,
    body {
      background: white !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    body * {
      visibility: hidden;
    }

    #salary-slip,
    #salary-slip * {
      visibility: visible;
    }

    #salary-slip {
      position: absolute !important;
      left: 0 !important;
      top: 0 !important;
      width: 100% !important;
      max-width: none !important;
      max-height: none !important;
      overflow: visible !important;
      background: white !important;
      color: #0f172a !important;
      box-shadow: none !important;
      border-radius: 0 !important;
    }

    .salary-slip-print {
      width: 100% !important;
      padding: 0 !important;
      background: white !important;
    }

    .salary-slip-print * {
      color: #0f172a !important;
      border-color: #cbd5e1 !important;
    }

    #salary-slip .print\\:hidden {
      display: none !important;
    }
  }
`}</style>