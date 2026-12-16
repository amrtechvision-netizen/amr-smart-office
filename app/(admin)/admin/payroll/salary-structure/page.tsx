"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  useRouter,
} from "next/navigation";

import toast from "react-hot-toast";

import {
  Save,
  Calculator,
  Search,
} from "lucide-react";

import {
  getEmployeesByCompany,
} from "@/services/employeeService";

import {
  getEmployeeSalaryStructure,
  saveEmployeeSalaryStructure,
  calculateGrossSalary,
  calculateTotalDeduction,
  calculateNetSalary,
} from "@/services/payrollService";

import {
  Employee,
} from "@/types/employee";

import {
  useAuth,
} from "@/context/AuthContext";

/**
 * =========================================================
 * PAGE
 * =========================================================
 */

export default function SalaryStructurePage() {
  /**
   * =======================================================
   * AUTH
   * =======================================================
   */

  const {
    employee: currentEmployee,
    loading: authLoading,
  } = useAuth();
  const router = useRouter();

  /**
   * =======================================================
   * COMPANY / EMPLOYEES
   * =======================================================
   */

  const [companyId, setCompanyId] =
    useState("");

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [loadingSalary, setLoadingSalary] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  /**
   * =======================================================
   * YEAR
   * =======================================================
   */

  const [year, setYear] =
    useState(
      new Date().getFullYear()
    );

  /**
   * =======================================================
   * MONTHLY SALARY
   * =======================================================
   */

  const [monthlySalary, setMonthlySalary] =
    useState(0);

  /**
   * =======================================================
   * EARNINGS
   * =======================================================
   */

  const [basicSalary, setBasicSalary] =
    useState(0);

  const [hra, setHra] =
    useState(0);

  const [da, setDa] =
    useState(0);

  const [conveyanceAllowance, setConveyanceAllowance] =
    useState(0);

  const [medicalAllowance, setMedicalAllowance] =
    useState(0);

  const [specialAllowance, setSpecialAllowance] =
    useState(0);

  const [otherAllowance, setOtherAllowance] =
    useState(0);

  /**
   * =======================================================
   * DEDUCTIONS
   *
   * ON  = deduction will happen
   * OFF = deduction will NOT happen
   * =======================================================
   */

  const [pfEnabled, setPfEnabled] =
    useState(false);

  const [pfAmount, setPfAmount] =
    useState(0);

  const [esiEnabled, setEsiEnabled] =
    useState(false);

  const [esiAmount, setEsiAmount] =
    useState(0);

  const [
    professionalTaxEnabled,
    setProfessionalTaxEnabled,
  ] = useState(false);

  const [
    professionalTaxAmount,
    setProfessionalTaxAmount,
  ] = useState(0);

  const [tdsEnabled, setTdsEnabled] =
    useState(false);

  const [tdsAmount, setTdsAmount] =
    useState(0);

  const [loanEnabled, setLoanEnabled] =
    useState(false);

  const [loanAmount, setLoanAmount] =
    useState(0);

  const [
    otherDeductionEnabled,
    setOtherDeductionEnabled,
  ] = useState(false);

  const [
    otherDeductionAmount,
    setOtherDeductionAmount,
  ] = useState(0);

  /**
   * =======================================================
   * LOAD COMPANY + EMPLOYEES
   *
   * Company ID AuthContext se.
   * =======================================================
   */

  useEffect(() => {
    if (authLoading) {
      return;
    }

    const currentCompanyId =
      currentEmployee?.companyId
        ?.trim()
        .toUpperCase() || "";

    console.log(
      "🔥 SALARY STRUCTURE PAGE LOADED"
    );

    console.log(
      "🔥 CURRENT AUTH EMPLOYEE:",
      currentEmployee
    );

    console.log(
      "🔥 COMPANY ID FROM AUTH:",
      currentCompanyId
    );

    if (!currentCompanyId) {
      console.error(
        "❌ COMPANY ID NOT FOUND FROM AUTH"
      );

      setCompanyId("");
      setEmployees([]);
      setLoading(false);

      return;
    }

    setCompanyId(
      currentCompanyId
    );

    loadEmployees(
      currentCompanyId
    );
  }, [
    authLoading,
    currentEmployee,
  ]);

  /**
   * =======================================================
   * LOAD EMPLOYEES
   * =======================================================
   */

  async function loadEmployees(
    id: string
  ) {
    try {
      setLoading(true);

      console.log(
        "🔥 LOADING EMPLOYEES FOR:",
        id
      );

      const data =
        await getEmployeesByCompany(id);

      console.log(
        "🔥 PAYROLL EMPLOYEES:",
        data
      );

      console.log(
        "🔥 EMPLOYEE COUNT:",
        data.length
      );

      const validEmployees =
        Array.isArray(data)
          ? data.filter(
              (item) =>
                item &&
                item.id &&
                item.role === "employee"
            )
          : [];

      console.log(
        "🔥 VALID PAYROLL EMPLOYEES:",
        validEmployees
      );

      setEmployees(
        validEmployees
      );
    } catch (error) {
      console.error(
        "❌ FAILED TO LOAD EMPLOYEES:",
        error
      );

      toast.error(
        "Failed to load employees."
      );

      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }

  /**
   * =======================================================
   * AUTOMATIC MONTHLY SALARY BREAKUP
   *
   * Basic              50%
   * HRA                20%
   * DA                 10%
   * Conveyance          5%
   * Medical             5%
   * Special             5%
   * Other               5%
   *
   * Total              100%
   * =======================================================
   */

  function applyMonthlySalaryBreakup(
    amount: number
  ) {
    const salary =
      Number(amount) || 0;

    setMonthlySalary(
      salary
    );

    if (salary <= 0) {
      setBasicSalary(0);
      setHra(0);
      setDa(0);
      setConveyanceAllowance(0);
      setMedicalAllowance(0);
      setSpecialAllowance(0);
      setOtherAllowance(0);

      return;
    }

    setBasicSalary(
      Math.round(
        salary * 0.50
      )
    );

    setHra(
      Math.round(
        salary * 0.20
      )
    );

    setDa(
      Math.round(
        salary * 0.10
      )
    );

    setConveyanceAllowance(
      Math.round(
        salary * 0.05
      )
    );

    setMedicalAllowance(
      Math.round(
        salary * 0.05
      )
    );

    setSpecialAllowance(
      Math.round(
        salary * 0.05
      )
    );

    setOtherAllowance(
      Math.round(
        salary * 0.05
      )
    );
  }

  /**
   * =======================================================
   * RESET SALARY
   * =======================================================
   */

  function resetSalary() {
    setMonthlySalary(0);

    setBasicSalary(0);
    setHra(0);
    setDa(0);

    setConveyanceAllowance(0);
    setMedicalAllowance(0);
    setSpecialAllowance(0);
    setOtherAllowance(0);

    setPfEnabled(false);
    setPfAmount(0);

    setEsiEnabled(false);
    setEsiAmount(0);

    setProfessionalTaxEnabled(false);
    setProfessionalTaxAmount(0);

    setTdsEnabled(false);
    setTdsAmount(0);

    setLoanEnabled(false);
    setLoanAmount(0);

    setOtherDeductionEnabled(false);
    setOtherDeductionAmount(0);
  }

  /**
   * =======================================================
   * LOAD SALARY STRUCTURE
   * =======================================================
   */

  async function loadSalaryStructure(
    employeeId: string,
    selectedYear: number
  ) {
    if (
      !companyId ||
      !employeeId ||
      !selectedYear
    ) {
      return;
    }

    try {
      setLoadingSalary(true);

      resetSalary();

      console.log(
        "🔥 LOADING SALARY STRUCTURE:",
        {
          companyId,
          employeeId,
          year: selectedYear,
        }
      );

      const existing =
        await getEmployeeSalaryStructure(
          companyId,
          employeeId,
          selectedYear
        );

      console.log(
        "🔥 EXISTING SALARY STRUCTURE:",
        existing
      );

      if (!existing) {
        console.log(
          "ℹ️ NO SALARY STRUCTURE FOUND FOR:",
          {
            companyId,
            employeeId,
            year: selectedYear,
          }
        );

        return;
      }

      /**
       * ===================================================
       * MONTHLY SALARY
       * ===================================================
       */

      const savedMonthlySalary =
        Number(
          (existing as any)
            .monthlySalary || 0
        );

      const calculatedMonthlySalary =
        Number(
          existing.basicSalary || 0
        ) +
        Number(
          existing.hra || 0
        ) +
        Number(
          existing.da || 0
        ) +
        Number(
          existing.conveyanceAllowance || 0
        ) +
        Number(
          existing.medicalAllowance || 0
        ) +
        Number(
          existing.specialAllowance || 0
        ) +
        Number(
          existing.otherAllowance || 0
        );

      setMonthlySalary(
        savedMonthlySalary ||
          calculatedMonthlySalary
      );

      /**
       * ===================================================
       * EARNINGS
       * ===================================================
       */

      setBasicSalary(
        Number(
          existing.basicSalary || 0
        )
      );

      setHra(
        Number(
          existing.hra || 0
        )
      );

      setDa(
        Number(
          existing.da || 0
        )
      );

      setConveyanceAllowance(
        Number(
          existing.conveyanceAllowance || 0
        )
      );

      setMedicalAllowance(
        Number(
          existing.medicalAllowance || 0
        )
      );

      setSpecialAllowance(
        Number(
          existing.specialAllowance || 0
        )
      );

      setOtherAllowance(
        Number(
          existing.otherAllowance || 0
        )
      );

      /**
       * ===================================================
       * PF
       * ===================================================
       */

      setPfEnabled(
        Boolean(
          existing.pfEnabled
        )
      );

      setPfAmount(
        Number(
          existing.pfAmount || 0
        )
      );

      /**
       * ===================================================
       * ESI
       * ===================================================
       */

      setEsiEnabled(
        Boolean(
          existing.esiEnabled
        )
      );

      setEsiAmount(
        Number(
          existing.esiAmount || 0
        )
      );

      /**
       * ===================================================
       * PROFESSIONAL TAX
       * ===================================================
       */

      setProfessionalTaxEnabled(
        Boolean(
          existing.professionalTaxEnabled
        )
      );

      setProfessionalTaxAmount(
        Number(
          existing.professionalTaxAmount || 0
        )
      );

      /**
       * ===================================================
       * TDS
       * ===================================================
       */

      setTdsEnabled(
        Boolean(
          existing.tdsEnabled
        )
      );

      setTdsAmount(
        Number(
          existing.tdsAmount || 0
        )
      );

      /**
       * ===================================================
       * LOAN
       * ===================================================
       */

      setLoanEnabled(
        Boolean(
          existing.loanEnabled
        )
      );

      setLoanAmount(
        Number(
          existing.loanAmount || 0
        )
      );

      /**
       * ===================================================
       * OTHER DEDUCTION
       * ===================================================
       */

      setOtherDeductionEnabled(
        Boolean(
          existing.otherDeductionEnabled
        )
      );

      setOtherDeductionAmount(
        Number(
          existing.otherDeductionAmount || 0
        )
      );
    } catch (error) {
      console.error(
        "❌ LOAD SALARY ERROR:",
        error
      );

      toast.error(
        "Failed to load salary structure."
      );
    } finally {
      setLoadingSalary(false);
    }
  }

  /**
   * =======================================================
   * EMPLOYEE CHANGE
   * =======================================================
   */

  async function handleEmployeeChange(
    employeeId: string
  ) {
    setSelectedEmployeeId(
      employeeId
    );

    if (!employeeId) {
      resetSalary();
      return;
    }

    await loadSalaryStructure(
      employeeId,
      year
    );
  }

  /**
   * =======================================================
   * YEAR CHANGE
   * =======================================================
   */

  async function handleYearChange(
    value: number
  ) {
    setYear(value);

    if (
      !companyId ||
      !selectedEmployeeId
    ) {
      return;
    }

    await loadSalaryStructure(
      selectedEmployeeId,
      value
    );
  }

  /**
   * =======================================================
   * SALARY OBJECT FOR CALCULATION
   * =======================================================
   */

  const salaryForCalculation =
    useMemo(
      () => ({
        basicSalary,
        hra,
        da,
        conveyanceAllowance,
        medicalAllowance,
        specialAllowance,
        otherAllowance,

        pfEnabled,
        pfAmount,

        esiEnabled,
        esiAmount,

        professionalTaxEnabled,
        professionalTaxAmount,

        tdsEnabled,
        tdsAmount,

        loanEnabled,
        loanAmount,

        otherDeductionEnabled,
        otherDeductionAmount,
      }),
      [
        basicSalary,
        hra,
        da,
        conveyanceAllowance,
        medicalAllowance,
        specialAllowance,
        otherAllowance,

        pfEnabled,
        pfAmount,

        esiEnabled,
        esiAmount,

        professionalTaxEnabled,
        professionalTaxAmount,

        tdsEnabled,
        tdsAmount,

        loanEnabled,
        loanAmount,

        otherDeductionEnabled,
        otherDeductionAmount,
      ]
    );

  /**
   * =======================================================
   * GROSS SALARY
   * =======================================================
   */

  const grossSalary =
    useMemo(
      () =>
        calculateGrossSalary(
          basicSalary,
          hra,
          otherAllowance,
          salaryForCalculation
        ),
      [
        basicSalary,
        hra,
        otherAllowance,
        salaryForCalculation,
      ]
    );

  /**
   * =======================================================
   * TOTAL DEDUCTION
   * =======================================================
   */

  const totalDeduction =
    useMemo(
      () =>
        calculateTotalDeduction(
          salaryForCalculation
        ),
      [
        salaryForCalculation,
      ]
    );

  /**
   * =======================================================
   * NET SALARY
   * =======================================================
   */

  const netSalary =
    useMemo(
      () =>
        calculateNetSalary(
          grossSalary,
          totalDeduction
        ),
      [
        grossSalary,
        totalDeduction,
      ]
    );

  /**
   * =======================================================
   * FILTER EMPLOYEES
   * =======================================================
   */

  const filteredEmployees =
    useMemo(() => {
      const value =
        search
          .trim()
          .toLowerCase();

      if (!value) {
        return employees;
      }

      return employees.filter(
        (employee) => {
          const employeeId =
            employee.employeeId
              ?.toLowerCase() || "";

          const firstName =
            employee.firstName
              ?.toLowerCase() || "";

          const lastName =
            employee.lastName
              ?.toLowerCase() || "";

          const fullName =
            (employee as any)
              .fullName
              ?.toLowerCase() || "";

          return (
            employeeId.includes(
              value
            ) ||
            firstName.includes(
              value
            ) ||
            lastName.includes(
              value
            ) ||
            fullName.includes(
              value
            )
          );
        }
      );
    }, [
      employees,
      search,
    ]);

  /**
   * =======================================================
   * SAVE
   * =======================================================
   */

  async function handleSave() {
    if (!companyId) {
      toast.error(
        "Company ID not found."
      );

      return;
    }

    if (!selectedEmployeeId) {
      toast.error(
        "Please select an employee."
      );

      return;
    }

    if (!year) {
      toast.error(
        "Salary year is required."
      );

      return;
    }

    if (monthlySalary < 0) {
      toast.error(
        "Monthly salary cannot be negative."
      );

      return;
    }

    if (basicSalary < 0) {
      toast.error(
        "Basic salary cannot be negative."
      );

      return;
    }

    const employee =
      employees.find(
        (item) =>
          item.id ===
          selectedEmployeeId
      );

    if (!employee) {
      toast.error(
        "Employee not found."
      );

      return;
    }

    try {
      setSaving(true);

      /**
       * ===================================================
       * SALARY STRUCTURE
       *
       * IMPORTANT:
       *
       * year MUST be saved.
       *
       * Payroll processing searches:
       *
       * companyId
       * employeeId
       * year
       * ===================================================
       */

      const salary = {
  companyId,

  employeeId:
    selectedEmployeeId,

  /**
   * IMPORTANT
   * Salary structure year
   */
  year: Number(year),

  /**
   * Monthly Salary
   */
  monthlySalary:
    Number(
      monthlySalary || 0
    ),

  /**
   * Earnings
   */
  basicSalary:
    Number(
      basicSalary || 0
    ),

  hra:
    Number(
      hra || 0
    ),

  da:
    Number(
      da || 0
    ),

  conveyanceAllowance:
    Number(
      conveyanceAllowance || 0
    ),

  medicalAllowance:
    Number(
      medicalAllowance || 0
    ),

  specialAllowance:
    Number(
      specialAllowance || 0
    ),

  otherAllowance:
    Number(
      otherAllowance || 0
    ),

  /**
   * PF
   */
  pfEnabled:
    Boolean(
      pfEnabled
    ),

  pfAmount:
    pfEnabled
      ? Number(
          pfAmount || 0
        )
      : 0,

  /**
   * ESI
   */
  esiEnabled:
    Boolean(
      esiEnabled
    ),

  esiAmount:
    esiEnabled
      ? Number(
          esiAmount || 0
        )
      : 0,

  /**
   * Professional Tax
   */
  professionalTaxEnabled:
    Boolean(
      professionalTaxEnabled
    ),

  professionalTaxAmount:
    professionalTaxEnabled
      ? Number(
          professionalTaxAmount || 0
        )
      : 0,

  /**
   * TDS
   */
  tdsEnabled:
    Boolean(
      tdsEnabled
    ),

  tdsAmount:
    tdsEnabled
      ? Number(
          tdsAmount || 0
        )
      : 0,

  /**
   * Loan
   */
  loanEnabled:
    Boolean(
      loanEnabled
    ),

  loanAmount:
    loanEnabled
      ? Number(
          loanAmount || 0
        )
      : 0,

  /**
   * Other Deduction
   */
  otherDeductionEnabled:
    Boolean(
      otherDeductionEnabled
    ),

  otherDeductionAmount:
    otherDeductionEnabled
      ? Number(
          otherDeductionAmount || 0
        )
      : 0,
};

      console.log(
        "🔥 SAVING SALARY STRUCTURE:",
        salary
      );

      await saveEmployeeSalaryStructure(
        salary as any
      );

      toast.success(
        `Salary structure saved for ${year}.`
      );

      /**
       * Reload saved structure
       * to confirm Firestore data.
       */

      await loadSalaryStructure(
        selectedEmployeeId,
        year
      );
    } catch (error) {
      console.error(
        "❌ SAVE SALARY ERROR:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save salary structure."
      );
    } finally {
      setSaving(false);
    }
  }

  /**
   * =======================================================
   * AUTH LOADING
   * =======================================================
   */

  if (authLoading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">
        <p className="text-slate-400">
          Loading user...
        </p>
      </div>
    );
  }

  /**
   * =======================================================
   * PAGE LOADING
   * =======================================================
   */

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">
        <p className="text-slate-400">
          Loading Salary Structure...
        </p>
      </div>
    );
  }

  /**
   * =======================================================
   * UI
   * =======================================================
   */

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

  <div>
    <h1 className="text-3xl font-bold text-white">
      Employee Salary Structure
    </h1>

    <p className="mt-1 text-sm text-slate-400">
      Configure employee monthly salary,
      automatic salary breakup and
      deduction settings.
    </p>
  </div>

  <button
    type="button"
    onClick={() =>
      router.push(
        "/admin/payroll/payroll-processing"
      )
    }
    className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-500"
  >
    Open Payroll Processing
  </button>

</div>

      {/* EMPLOYEE */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="grid gap-5 md:grid-cols-2">

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Employee
            </label>

            <div className="relative mb-3">

              <Search
                size={18}
                className="absolute left-3 top-3 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search employee..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-cyan-500"
              />

            </div>

            <select
              value={
                selectedEmployeeId
              }
              onChange={(event) =>
                handleEmployeeChange(
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >

              <option value="">
                Select Employee
              </option>

              {filteredEmployees.map(
                (employee) => {

                  const name =
                    [
                      employee.firstName,
                      employee.lastName,
                    ]
                      .filter(Boolean)
                      .join(" ");

                  return (
                    <option
                      key={
                        employee.id
                      }
                      value={
                        employee.id
                      }
                    >
                      {employee.employeeId ||
                        employee.id}{" "}
                      -{" "}
                      {name ||
                        (employee as any)
                          .fullName ||
                        "Unnamed Employee"}
                    </option>
                  );
                }
              )}

            </select>

            {filteredEmployees.length ===
              0 && (
              <p className="mt-2 text-xs text-red-400">
                No employees found for
                company{" "}
                {companyId || "N/A"}.
              </p>
            )}

          </div>

          {/* YEAR */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Salary Year
            </label>

            <select
              value={year}
              onChange={(event) =>
                handleYearChange(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >

              {[0, 1, 2].map(
                (offset) => {

                  const itemYear =
                    new Date().getFullYear() +
                    offset;

                  return (
                    <option
                      key={
                        itemYear
                      }
                      value={
                        itemYear
                      }
                    >
                      {itemYear}
                    </option>
                  );
                }
              )}

            </select>

          </div>

        </div>

        {loadingSalary && (
          <p className="mt-4 text-sm text-cyan-400">
            Loading existing salary structure...
          </p>
        )}

      </div>

      {/* SALARY DETAILS */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5 flex items-center gap-3">

          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <Calculator
              size={20}
            />
          </div>

          <div>

            <h2 className="text-xl font-bold text-white">
              Salary Details
            </h2>

            <p className="text-sm text-slate-400">
              Monthly salary and automatic
              salary breakup
            </p>

          </div>

        </div>

        {/* MONTHLY SALARY */}

        <div className="mb-6 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-5">

          <label className="mb-2 block text-sm font-medium text-cyan-300">
            Monthly Salary
          </label>

          <input
            type="number"
            min="0"
            value={
              monthlySalary
            }
            onChange={(event) =>
              applyMonthlySalaryBreakup(
                Number(
                  event.target.value
                ) || 0
              )
            }
            placeholder="Enter monthly salary"
            className="w-full rounded-xl border border-cyan-500/40 bg-slate-950 px-4 py-3 text-xl font-semibold text-white outline-none focus:border-cyan-400"
          />

          <p className="mt-2 text-xs text-slate-400">
            Enter monthly salary. All salary
            components will be calculated
            automatically. You can still
            manually change any component.
          </p>

        </div>

        {/* EARNINGS */}

        <div className="grid gap-5 md:grid-cols-3">

          <SalaryInput
            label="Basic Salary"
            value={
              basicSalary
            }
            onChange={
              setBasicSalary
            }
          />

          <SalaryInput
            label="HRA"
            value={
              hra
            }
            onChange={
              setHra
            }
          />

          <SalaryInput
            label="DA"
            value={
              da
            }
            onChange={
              setDa
            }
          />

          <SalaryInput
            label="Conveyance Allowance"
            value={
              conveyanceAllowance
            }
            onChange={
              setConveyanceAllowance
            }
          />

          <SalaryInput
            label="Medical Allowance"
            value={
              medicalAllowance
            }
            onChange={
              setMedicalAllowance
            }
          />

          <SalaryInput
            label="Special Allowance"
            value={
              specialAllowance
            }
            onChange={
              setSpecialAllowance
            }
          />

          <SalaryInput
            label="Other Allowance"
            value={
              otherAllowance
            }
            onChange={
              setOtherAllowance
            }
          />

        </div>

      </div>

      {/* DEDUCTIONS */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5">

          <h2 className="text-xl font-bold text-white">
            Salary Deductions
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Only selected deductions will
            be deducted from salary.
          </p>

        </div>

        <div className="space-y-3">

          <DeductionRow
            label="Provident Fund (PF)"
            enabled={
              pfEnabled
            }
            amount={
              pfAmount
            }
            onEnabledChange={
              setPfEnabled
            }
            onAmountChange={
              setPfAmount
            }
          />

          <DeductionRow
            label="Employee State Insurance (ESI)"
            enabled={
              esiEnabled
            }
            amount={
              esiAmount
            }
            onEnabledChange={
              setEsiEnabled
            }
            onAmountChange={
              setEsiAmount
            }
          />

          <DeductionRow
            label="Professional Tax"
            enabled={
              professionalTaxEnabled
            }
            amount={
              professionalTaxAmount
            }
            onEnabledChange={
              setProfessionalTaxEnabled
            }
            onAmountChange={
              setProfessionalTaxAmount
            }
          />

          <DeductionRow
            label="TDS"
            enabled={
              tdsEnabled
            }
            amount={
              tdsAmount
            }
            onEnabledChange={
              setTdsEnabled
            }
            onAmountChange={
              setTdsAmount
            }
          />

          <DeductionRow
            label="Loan / Advance"
            enabled={
              loanEnabled
            }
            amount={
              loanAmount
            }
            onEnabledChange={
              setLoanEnabled
            }
            onAmountChange={
              setLoanAmount
            }
          />

          <DeductionRow
            label="Other Deduction"
            enabled={
              otherDeductionEnabled
            }
            amount={
              otherDeductionAmount
            }
            onEnabledChange={
              setOtherDeductionEnabled
            }
            onAmountChange={
              setOtherDeductionAmount
            }
          />

        </div>

      </div>

      {/* SUMMARY */}

      <div className="grid gap-4 md:grid-cols-4">

        <SalarySummary
          label="Monthly Salary"
          value={
            monthlySalary
          }
        />

        <SalarySummary
          label="Gross Salary"
          value={
            grossSalary
          }
        />

        <SalarySummary
          label="Total Deduction"
          value={
            totalDeduction
          }
        />

        <SalarySummary
          label="Net Salary"
          value={
            netSalary
          }
        />

      </div>

      {/* SAVE */}

      <div className="flex justify-end">

        <button
          type="button"
          onClick={
            handleSave
          }
          disabled={
            saving ||
            loadingSalary ||
            !selectedEmployeeId
          }
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        >

          <Save
            size={18}
          />

          {saving
            ? "Saving..."
            : "Save Salary Structure"}

        </button>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * SALARY INPUT
 * =========================================================
 */

function SalaryInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (
    value: number
  ) => void;
}) {
  return (
    <div>

      <label className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </label>

      <input
        type="number"
        min="0"
        value={
          value
        }
        onChange={(event) =>
          onChange(
            Number(
              event.target.value
            ) || 0
          )
        }
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
      />

    </div>
  );
}

/**
 * =========================================================
 * DEDUCTION ROW
 * =========================================================
 */

function DeductionRow({
  label,
  enabled,
  amount,
  onEnabledChange,
  onAmountChange,
}: {
  label: string;
  enabled: boolean;
  amount: number;
  onEnabledChange: (
    value: boolean
  ) => void;
  onAmountChange: (
    value: number
  ) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <label className="flex cursor-pointer items-center gap-3">

          <input
            type="checkbox"
            checked={
              enabled
            }
            onChange={(event) =>
              onEnabledChange(
                event.target.checked
              )
            }
            className="h-5 w-5 accent-cyan-500"
          />

          <span className="font-medium text-white">
            {label}
          </span>

          <span
            className={
              enabled
                ? "text-xs text-emerald-400"
                : "text-xs text-slate-500"
            }
          >
            {enabled
              ? "Deducting"
              : "Not Deducting"}
          </span>

        </label>

        <div className="flex items-center gap-3">

          <span className="text-sm text-slate-500">
            Amount
          </span>

          <input
            type="number"
            min="0"
            disabled={
              !enabled
            }
            value={
              amount
            }
            onChange={(event) =>
              onAmountChange(
                Number(
                  event.target.value
                ) || 0
              )
            }
            className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-right text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
          />

        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * SUMMARY
 * =========================================================
 */

function SalarySummary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold text-white">
        ₹
        {Number(
          value || 0
        ).toLocaleString(
          "en-IN"
        )}
      </p>

    </div>
  );
}