"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";

import {
  getMonthlyAttendance,
} from "@/services/employeeAttendanceHistoryService";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

import {
  getCompanySites,
} from "@/services/siteService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

import {
  getTodayAttendance,
  punchIn,
  punchOut,
} from "@/services/attendanceService";

import {
  getAttendanceSettings,
} from "@/services/attendanceSettingsService";

/* =========================================================
   TYPES
========================================================= */

type AttendanceRecord = {
  id?: string;

  date: string;

  day?: string;

  status?: string;

  dayType?: string;

  firstPunchIn?: any;

  lastPunchOut?: any;

  workingMinutes?: number;

  lateMinutes?: number;

  earlyMinutes?: number;

  firstPunchInTime?: any;

  lastPunchOutTime?: any;

  holidayName?: string;

  isWeeklyOff?: boolean;

  isHoliday?: boolean;

  workedOnOffDay?: boolean;

  isLeave?: boolean;

  approvedLeave?: boolean;

  leaveApproved?: boolean;

  [key: string]: any;
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function EmployeeAttendance() {
  const { employee } = useAuth();

  /* =======================================================
     TODAY ASSIGNMENT
  ======================================================= */

  const [assignment, setAssignment] =
    useState<any>(null);

  const [site, setSite] =
    useState<any>(null);

  const [shift, setShift] =
    useState<any>(null);

  const [attendance, setAttendance] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [processing, setProcessing] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState(false);

  /* =======================================================
     MONTHLY HISTORY
  ======================================================= */

  const currentDate =
    new Date();

  const [historyYear, setHistoryYear] =
    useState(
      currentDate.getFullYear()
    );

  const [historyMonth, setHistoryMonth] =
    useState(
      currentDate.getMonth() + 1
    );

  const [historyRecords, setHistoryRecords] =
    useState<AttendanceRecord[]>([]);

  const [historySummary, setHistorySummary] =
    useState<any>(null);

  const [historyLoading, setHistoryLoading] =
    useState(false);

  /* =======================================================
     ADMIN ATTENDANCE SETTINGS
  ======================================================= */

  const [weeklyOff, setWeeklyOff] =
    useState<number[]>([]);

  const [holidays, setHolidays] =
    useState<any[]>([]);

  /* =======================================================
     DATE HELPERS
  ======================================================= */

  function pad(value: number) {
    return String(value).padStart(
      2,
      "0"
    );
  }

  function formatDate(
    year: number,
    month: number,
    day: number
  ) {
    return `${year}-${pad(month)}-${pad(day)}`;
  }

  function parseLocalDate(
    dateString: string
  ) {
    return new Date(
      `${dateString}T00:00:00`
    );
  }

  function addDaysToDate(
    dateString: string,
    days: number
  ) {
    const date =
      parseLocalDate(
        dateString
      );

    date.setDate(
      date.getDate() + days
    );

    return formatDate(
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate()
    );
  }

  /* =======================================================
     NORMALIZE HOLIDAY DATE
  ======================================================= */

  function normalizeHolidayDate(
    value: any
  ): string {
    if (!value) {
      return "";
    }

    /* Firestore Timestamp */
    if (
      typeof value?.toDate ===
      "function"
    ) {
      const date =
        value.toDate();

      if (
        date instanceof Date &&
        !Number.isNaN(
          date.getTime()
        )
      ) {
        return formatDate(
          date.getFullYear(),
          date.getMonth() + 1,
          date.getDate()
        );
      }
    }

    /* Firestore timestamp object */
    if (
      typeof value?.seconds ===
      "number"
    ) {
      const date =
        new Date(
          value.seconds * 1000
        );

      if (
        !Number.isNaN(
          date.getTime()
        )
      ) {
        return formatDate(
          date.getFullYear(),
          date.getMonth() + 1,
          date.getDate()
        );
      }
    }

    /* Date object */
    if (
      value instanceof Date
    ) {
      if (
        !Number.isNaN(
          value.getTime()
        )
      ) {
        return formatDate(
          value.getFullYear(),
          value.getMonth() + 1,
          value.getDate()
        );
      }
    }

    /* String */
    if (
      typeof value ===
      "string"
    ) {
      const trimmed =
        value.trim();

      const directMatch =
        trimmed.match(
          /^(\d{4})-(\d{1,2})-(\d{1,2})/
        );

      if (directMatch) {
        return formatDate(
          Number(
            directMatch[1]
          ),
          Number(
            directMatch[2]
          ),
          Number(
            directMatch[3]
          )
        );
      }

      const parsed =
        new Date(
          trimmed
        );

      if (
        !Number.isNaN(
          parsed.getTime()
        )
      ) {
        return formatDate(
          parsed.getFullYear(),
          parsed.getMonth() + 1,
          parsed.getDate()
        );
      }
    }

    return "";
  }

  /* =======================================================
     GET EMPLOYEE JOINING DATE
     
     Supports common possible field names.
  ======================================================= */

  function getEmployeeJoiningDate():
    string | null {
    const possibleValues: any[] = [
      employee?.joiningDate,
      (employee as any)?.dateOfJoining,
      (employee as any)?.doj,
      (employee as any)?.employmentStartDate,
    ];

    for (
      const value of possibleValues
    ) {
      const normalized =
        normalizeHolidayDate(
          value
        );

      if (normalized) {
        return normalized;
      }
    }

    return null;
  }

  /* =======================================================
     GET MONTH RANGE
     
     IMPORTANT:
     Current month = only up to today.
     Previous month = full month.
     Future month = no records.
  ======================================================= */

  function getMonthDateRange(
    year: number,
    month: number
  ) {
    const firstDate =
      formatDate(
        year,
        month,
        1
      );

    const lastDay =
      new Date(
        year,
        month,
        0
      ).getDate();

    const lastDate =
      formatDate(
        year,
        month,
        lastDay
      );

    const today =
      new Date();

    const todayString =
      formatDate(
        today.getFullYear(),
        today.getMonth() + 1,
        today.getDate()
      );

    let effectiveLastDate =
      lastDate;

    if (
      year >
        today.getFullYear() ||
      (
        year ===
          today.getFullYear() &&
        month >
          today.getMonth() + 1
      )
    ) {
      return {
        firstDate,
        lastDate: "",
      };
    }

    if (
      year ===
        today.getFullYear() &&
      month ===
        today.getMonth() + 1
    ) {
      effectiveLastDate =
        todayString;
    }

    return {
      firstDate,
      lastDate:
        effectiveLastDate,
    };
  }

  /* =======================================================
     GET ALL DATES BETWEEN TWO DATES
  ======================================================= */

  function getDatesBetween(
    startDate: string,
    endDate: string
  ) {
    const dates: string[] = [];

    let current =
      startDate;

    while (
      current <= endDate
    ) {
      dates.push(
        current
      );

      current =
        addDaysToDate(
          current,
          1
        );
    }

    return dates;
  }

  /* =======================================================
     GET RECORD BY DATE
  ======================================================= */

  function getRecordByDate(
    records: AttendanceRecord[],
    date: string
  ) {
    return records.find(
      (
        record
      ) =>
        record?.date ===
        date
    );
  }

  /* =======================================================
     APPROVED LEAVE CHECK
     
     Leave NEVER becomes Absent.
  ======================================================= */

  function isApprovedLeaveRecord(
    record: AttendanceRecord | null | undefined
  ) {
    if (!record) {
      return false;
    }

    const status =
      String(
        record?.status || ""
      ).toLowerCase();

    const dayType =
      String(
        record?.dayType || ""
      ).toLowerCase();

    return (
      status.includes(
        "leave"
      ) ||
      dayType.includes(
        "leave"
      ) ||
      record?.isLeave === true ||
      record?.approvedLeave ===
        true ||
      record?.leaveApproved ===
        true
    );
  }

  /* =======================================================
     PUNCH CHECK
  ======================================================= */

  function hasPunch(
    record: AttendanceRecord | null | undefined
  ) {
    if (!record) {
      return false;
    }

    return Boolean(
      record?.firstPunchIn ||
        record?.lastPunchOut ||
        record?.firstPunchInTime ||
        record?.lastPunchOutTime ||
        Number(
          record?.workingMinutes
        ) > 0
    );
  }

  /* =======================================================
     ABSENT CHECK
     
     IMPORTANT:
     Only real Absent records are considered.
     
     Approved Leave = NOT ABSENT.
     
     Weekly Off / Holiday are NOT initially absent.
  ======================================================= */

  function isAbsentRecord(
    record: AttendanceRecord | null | undefined
  ) {
    if (!record) {
      return false;
    }

    if (
      isApprovedLeaveRecord(
        record
      )
    ) {
      return false;
    }

    const status =
      String(
        record?.status || ""
      ).toLowerCase();

    return (
      status ===
        "absent" ||
      status.includes(
        "absent"
      )
    );
  }

  /* =======================================================
     CHECK CONSECUTIVE ABSENT DAYS
     
     Example:
     
     Special Date = 2026-08-10
     
     direction -1, count 5:
     
     Aug 9
     Aug 8
     Aug 7
     Aug 6
     Aug 5
     
     ALL must be Absent.
  ======================================================= */

  function hasConsecutiveAbsentDays(
    records: AttendanceRecord[],
    specialDate: string,
    direction: 1 | -1,
    count: number
  ) {
    for (
      let index = 1;
      index <= count;
      index++
    ) {
      const checkDate =
        addDaysToDate(
          specialDate,
          direction *
            index
        );

      const record =
        getRecordByDate(
          records,
          checkDate
        );

      if (
        !isAbsentRecord(
          record
        )
      ) {
        return false;
      }
    }

    return true;
  }

  /* =======================================================
     5-DAY ABSENCE RULE
     
     Weekly Off / Holiday becomes Absent if:
     
     5 consecutive Absent days BEFORE
     OR
     5 consecutive Absent days AFTER
  ======================================================= */

  function matchesFiveDayAbsenceRule(
    records: AttendanceRecord[],
    specialDate: string
  ) {
    const fiveBefore =
      hasConsecutiveAbsentDays(
        records,
        specialDate,
        -1,
        5
      );

    const fiveAfter =
      hasConsecutiveAbsentDays(
        records,
        specialDate,
        1,
        5
      );

    return (
      fiveBefore ||
      fiveAfter
    );
  }

  /* =======================================================
     8-DAY ABSENCE RULE
     
     Also preserved:
     
     A A A A
     Special
     A A A A
     
     OR special day at beginning/end.
  ======================================================= */

  function matchesEightDayAbsenceRule(
    records: AttendanceRecord[],
    specialDate: string
  ) {
    const fourBefore =
      hasConsecutiveAbsentDays(
        records,
        specialDate,
        -1,
        4
      );

    const fourAfter =
      hasConsecutiveAbsentDays(
        records,
        specialDate,
        1,
        4
      );

    if (
      fourBefore &&
      fourAfter
    ) {
      return true;
    }

    let sevenAfter =
      true;

    for (
      let index = 1;
      index <= 7;
      index++
    ) {
      const checkDate =
        addDaysToDate(
          specialDate,
          index
        );

      const record =
        getRecordByDate(
          records,
          checkDate
        );

      if (
        !isAbsentRecord(
          record
        )
      ) {
        sevenAfter =
          false;

        break;
      }
    }

    if (sevenAfter) {
      return true;
    }

    let sevenBefore =
      true;

    for (
      let index = 1;
      index <= 7;
      index++
    ) {
      const checkDate =
        addDaysToDate(
          specialDate,
          -index
        );

      const record =
        getRecordByDate(
          records,
          checkDate
        );

      if (
        !isAbsentRecord(
          record
        )
      ) {
        sevenBefore =
          false;

        break;
      }
    }

    return sevenBefore;
  }

  /* =======================================================
     LOAD TODAY ATTENDANCE
  ======================================================= */

  useEffect(() => {
    if (!employee?.id) {
      return;
    }

    loadAttendanceData();
  }, [employee?.id]);

  async function loadAttendanceData() {
    try {
      setLoading(true);

      if (!employee?.id) {
        return;
      }

      /* ===================================================
         GET ASSIGNMENT
      =================================================== */

      const assignmentData =
        await getEmployeeAssignment(
          employee.id
        );

      if (!assignmentData) {
        setAssignment(null);
        setSite(null);
        setShift(null);
        setAttendance([]);

        return;
      }

      setAssignment(
        assignmentData
      );

      /* ===================================================
         GET SITE + SHIFT
      =================================================== */

      const [
        sites,
        shifts,
      ] = await Promise.all([
        getCompanySites(
          assignmentData.companyId
        ),

        getCompanyShifts(
          assignmentData.companyId
        ),
      ]);

      /* ===================================================
         RESOLVE SITE
      =================================================== */

      const selectedSite =
        sites.find(
          (item: any) =>
            item.id ===
            assignmentData.siteId
        );

      /* ===================================================
         RESOLVE SHIFT
      =================================================== */

      const selectedShift =
        shifts.find(
          (item: any) =>
            item.id ===
            assignmentData.shiftId
        );

      setSite(
        selectedSite ||
          null
      );

      setShift(
        selectedShift ||
          null
      );

      /* ===================================================
         TODAY ATTENDANCE
      =================================================== */

      const todayAttendance =
        await getTodayAttendance(
          employee.id
        );

      setAttendance(
        Array.isArray(
          todayAttendance
        )
          ? todayAttendance
          : []
      );
    } catch (error) {
      console.error(
        "Failed to load attendance:",
        error
      );

      toast.error(
        "Failed to load attendance"
      );
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     LOAD MONTHLY HISTORY
  ======================================================= */

  useEffect(() => {
    if (!employee?.id) {
      return;
    }

    loadAttendanceHistory();
  }, [
    employee?.id,
    historyYear,
    historyMonth,
  ]);

  async function loadAttendanceHistory() {
    if (!employee?.id) {
      return;
    }

    try {
      setHistoryLoading(
        true
      );

      /* ===================================================
         GET ASSIGNMENT
      =================================================== */

      const assignmentData =
        await getEmployeeAssignment(
          employee.id
        );

      if (
        !assignmentData?.companyId
      ) {
        setHistoryRecords(
          []
        );

        setHistorySummary(
          null
        );

        setWeeklyOff(
          []
        );

        setHolidays(
          []
        );

        return;
      }

      const companyId =
        assignmentData.companyId;

      /* ===================================================
         GET MONTHLY ATTENDANCE
      =================================================== */

      const result =
        await getMonthlyAttendance(
          employee.id,
          historyYear,
          historyMonth
        );

      /* ===================================================
         GET SETTINGS
      =================================================== */

      let settings: any =
        null;

      try {
        settings =
          await getAttendanceSettings(
            companyId
          );
      } catch (
        settingsError
      ) {
        console.error(
          "Failed to load attendance settings:",
          settingsError
        );
      }

      /* ===================================================
         WEEKLY OFF
      =================================================== */

      const configuredWeeklyOff =
        Array.isArray(
          settings?.weeklyOff
        )
          ? settings.weeklyOff
          : Array.isArray(
              settings?.weeklyOffDays
            )
          ? settings.weeklyOffDays
          : Array.isArray(
              settings?.weeklyOffDay
            )
          ? settings.weeklyOffDay
          : [];

      const normalizedWeeklyOff =
        configuredWeeklyOff
          .map(
            (day: any) => {
              const numberDay =
                Number(day);

              if (
                Number.isInteger(
                  numberDay
                ) &&
                numberDay >=
                  0 &&
                numberDay <=
                  6
              ) {
                return numberDay;
              }

              return null;
            }
          )
          .filter(
            (
              day: number | null
            ): day is number =>
              day !== null
          );

      setWeeklyOff(
        normalizedWeeklyOff
      );

      /* ===================================================
         HOLIDAYS
      =================================================== */

      const configuredHolidays =
        Array.isArray(
          settings?.holidays
        )
          ? settings.holidays
          : [];

      const activeHolidays =
        configuredHolidays
          .map(
            (
              holiday: any
            ) => ({
              ...holiday,

              normalizedDate:
                normalizeHolidayDate(
                  holiday?.date ||
                    holiday?.holidayDate ||
                    holiday?.startDate
                ),
            })
          )
          .filter(
            (
              holiday: any
            ) =>
              holiday.normalizedDate
          )
          .filter(
            (
              holiday: any
            ) => {
              const prefix =
                `${historyYear}-${pad(
                  historyMonth
                )}`;

              return holiday.normalizedDate.startsWith(
                prefix
              );
            }
          );

      setHolidays(
        activeHolidays
      );

      /* ===================================================
         BASE RECORDS
      =================================================== */

      const baseRecords: AttendanceRecord[] =
  Array.isArray(result.records)
    ? result.records.map((record) => ({
        ...record,
        dayType: record.dayType ?? undefined,
      }))
    : [];

      /* ===================================================
         MONTH RANGE
      =================================================== */

      const {
        firstDate,
        lastDate,
      } =
        getMonthDateRange(
          historyYear,
          historyMonth
        );

      if (!lastDate) {
        setHistoryRecords(
          []
        );

        setHistorySummary(
          null
        );

        return;
      }

      /* ===================================================
         JOINING DATE
         
         Don't show attendance before joining.
      =================================================== */

      const joiningDate =
        getEmployeeJoiningDate();

      let effectiveStartDate =
        firstDate;

      if (
        joiningDate &&
        joiningDate >
          effectiveStartDate
      ) {
        effectiveStartDate =
          joiningDate;
      }

      /* ===================================================
         CREATE CALENDAR DATES
         
         THIS IS IMPORTANT.
         
         If service only returns actual attendance,
         missing dates are created as Absent.
      =================================================== */

      const monthDates =
        getDatesBetween(
          effectiveStartDate,
          lastDate
        );

      /* ===================================================
         MAP SERVICE RECORDS
      =================================================== */

      const recordMap =
        new Map<
          string,
          AttendanceRecord
        >();

      baseRecords.forEach(
        (
          record
        ) => {
          if (
            record?.date
          ) {
            recordMap.set(
              record.date,
              record
            );
          }
        }
      );

      /* ===================================================
         CREATE COMPLETE CALENDAR
      =================================================== */

      const calendarRecords: AttendanceRecord[] =
        monthDates.map(
          (
            date
          ) => {
            const existing =
              recordMap.get(
                date
              );

            if (
              existing
            ) {
              return {
                ...existing,
                date,
              };
            }

            const dateObject =
              parseLocalDate(
                date
              );

            const day =
              dateObject.toLocaleDateString(
                "en-US",
                {
                  weekday:
                    "long",
                }
              );

            /*
             * No actual attendance record.
             *
             * This becomes Absent temporarily.
             *
             * Later Weekly Off / Holiday rule
             * will decide whether special day
             * remains Weekly Off/Holiday or
             * becomes Absent.
             */
            return {
              date,

              day,

              status:
                "Absent",

              workingMinutes:
                0,

              lateMinutes:
                0,

              earlyMinutes:
                0,

              firstPunchIn:
                null,

              lastPunchOut:
                null,
            };
          }
        );

      /* ===================================================
         FIRST PASS
         
         Determine Weekly Off / Holiday.
         
         IMPORTANT:
         We DO NOT immediately change them to
         Weekly Off/Holiday before checking absence.
      =================================================== */

      const preparedRecords =
        calendarRecords.map(
          (
            record
          ) => {
            const recordDate =
              record.date;

            const dateObject =
              parseLocalDate(
                recordDate
              );

            const dayOfWeek =
              dateObject.getDay();

            const isWeeklyOff =
              normalizedWeeklyOff.includes(
                dayOfWeek
              );

            const holiday =
              activeHolidays.find(
                (
                  item: any
                ) =>
                  item.normalizedDate ===
                  recordDate
              );

            const isHoliday =
              Boolean(
                holiday
              );

            const holidayName =
              record?.holidayName ||
              holiday?.name ||
              holiday?.title ||
              "";

            return {
              ...record,

              day:
                record?.day ||
                dateObject.toLocaleDateString(
                  "en-US",
                  {
                    weekday:
                      "long",
                  }
                ),

              isWeeklyOff,

              isHoliday,

              holidayName,
            };
          }
        );

      /* ===================================================
         IMPORTANT RULE PROCESSING
         
         We now have ALL dates.
         
         This is where the missing rule was previously
         NOT being applied.
      =================================================== */

      const enrichedRecords =
        preparedRecords.map(
          (
            record
          ) => {
            const isWeeklyOff =
              record.isWeeklyOff ===
              true;

            const isHoliday =
              record.isHoliday ===
              true;

            const specialDay =
              isWeeklyOff ||
              isHoliday;

            const worked =
              hasPunch(
                record
              );

            const approvedLeave =
              isApprovedLeaveRecord(
                record
              );

            let status =
              String(
                record?.status ||
                  "Absent"
              );

            /* =================================================
               APPROVED LEAVE
               
               NEVER change to Absent.
            ================================================= */

            if (
              approvedLeave
            ) {
              return {
                ...record,

                status:
                  record.status ||
                  "Leave",

                workedOnOffDay:
                  false,
              };
            }

            /* =================================================
               WORKED ON HOLIDAY
               
               Keep Holiday + Present.
            ================================================= */

            if (
              isHoliday &&
              worked
            ) {
              return {
                ...record,

                status:
                  "Present • Holiday",

                workedOnOffDay:
                  true,
              };
            }

            /* =================================================
               WORKED ON WEEKLY OFF
               
               Keep Weekly Off + Present.
            ================================================= */

            if (
              isWeeklyOff &&
              worked
            ) {
              return {
                ...record,

                status:
                  "Present • Weekly Off",

                workedOnOffDay:
                  true,
              };
            }

            /* =================================================
               NORMAL WORKED DAY
            ================================================= */

            if (
              worked
            ) {
              return {
                ...record,

                status:
                  status ===
                  "Absent"
                    ? "Present"
                    : status,

                workedOnOffDay:
                  false,
              };
            }

            /* =================================================
               SPECIAL DAY
               
               CHECK 5-DAY RULE FIRST.
               
               If:
               
               A
               A
               A
               A
               A
               Weekly Off
               
               => Weekly Off becomes Absent.
            ================================================= */

            if (
              specialDay
            ) {
              const matchesFive =
                matchesFiveDayAbsenceRule(
                  preparedRecords,
                  record.date
                );

              const matchesEight =
                matchesEightDayAbsenceRule(
                  preparedRecords,
                  record.date
                );

              if (
                matchesFive ||
                matchesEight
              ) {
                return {
                  ...record,

                  status:
                    "Absent",

                  workedOnOffDay:
                    false,

                  absenceRuleApplied:
                    matchesFive
                      ? "5-day"
                      : "8-day",
                };
              }

              /* =============================================
                 Normal Weekly Off
              ============================================= */

              if (
                isWeeklyOff
              ) {
                return {
                  ...record,

                  status:
                    "Weekly Off",

                  workedOnOffDay:
                    false,
                };
              }

              /* =============================================
                 Normal Holiday
              ============================================= */

              if (
                isHoliday
              ) {
                return {
                  ...record,

                  status:
                    "Holiday",

                  workedOnOffDay:
                    false,
                };
              }
            }

            /* =================================================
               NORMAL ABSENT
            ================================================= */

            return {
              ...record,

              status:
                "Absent",

              workedOnOffDay:
                false,
            };
          }
        );

      /* ===================================================
         SET RECORDS
      =================================================== */

      setHistoryRecords(
        enrichedRecords
      );

      /* ===================================================
         CALCULATE SUMMARY FROM FINAL STATUS
         
         This ensures Weekly Off converted to Absent
         is counted as Absent.
      =================================================== */

      let presentCount =
        0;

      let absentCount =
        0;

      let weeklyOffCount =
        0;

      let holidayCount =
        0;

      let totalWorkingMinutes =
        0;

      let totalLateMinutes =
        0;

      let totalEarlyMinutes =
        0;

      enrichedRecords.forEach(
        (
          record
        ) => {
          const status =
            String(
              record?.status ||
                ""
            );

          if (
            status ===
              "Present" ||
            status ===
              "Present • Weekly Off" ||
            status ===
              "Present • Holiday"
          ) {
            presentCount++;
          }

          if (
            status ===
            "Absent"
          ) {
            absentCount++;
          }

          if (
            status ===
            "Weekly Off"
          ) {
            weeklyOffCount++;
          }

          if (
            status ===
            "Holiday"
          ) {
            holidayCount++;
          }

          totalWorkingMinutes +=
            Number(
              record?.workingMinutes
            ) || 0;

          totalLateMinutes +=
            Number(
              record?.lateMinutes
            ) || 0;

          totalEarlyMinutes +=
            Number(
              record?.earlyMinutes
            ) || 0;
        }
      );

      const monthlySummary = {
        present:
          presentCount,

        absent:
          absentCount,

        weeklyOff:
          weeklyOffCount,

        holiday:
          holidayCount,

        totalWorkingMinutes,

        totalLateMinutes,

        totalEarlyMinutes,
      };

      setHistorySummary(
        monthlySummary
      );

      /* ===================================================
         DEBUG
         
         Check browser console.
      =================================================== */

      console.log(
        "========== EMPLOYEE ATTENDANCE DEBUG =========="
      );

      console.log(
        "Base Records:",
        baseRecords
      );

      console.log(
        "Calendar Records:",
        calendarRecords
      );

      console.log(
        "Weekly Off:",
        normalizedWeeklyOff
      );

      console.log(
        "Holidays:",
        activeHolidays
      );

      console.log(
        "Final Enriched Records:",
        enrichedRecords
      );

      console.log(
        "Final Summary:",
        monthlySummary
      );

      console.log(
        "==============================================="
      );
    } catch (error) {
      console.error(
        "Failed to load attendance history:",
        error
      );

      toast.error(
        "Failed to load attendance history"
      );

      setHistoryRecords(
        []
      );

      setHistorySummary(
        null
      );

      setWeeklyOff(
        []
      );

      setHolidays(
        []
      );
    } finally {
      setHistoryLoading(
        false
      );
    }
  }

  /* =======================================================
     LOCATION
  ======================================================= */

  function getCurrentLocation(): Promise<{
    latitude: number;
    longitude: number;
  }> {
    return new Promise(
      (
        resolve,
        reject
      ) => {
        if (
          !navigator.geolocation
        ) {
          reject(
            new Error(
              "Geolocation is not supported by this browser."
            )
          );

          return;
        }

        navigator.geolocation.getCurrentPosition(
          (
            position
          ) => {
            resolve({
              latitude:
                position.coords
                  .latitude,

              longitude:
                position.coords
                  .longitude,
            });
          },

          (
            error
          ) => {
            switch (
              error.code
            ) {
              case 1:
                reject(
                  new Error(
                    "Location permission denied. Please allow location access."
                  )
                );
                break;

              case 2:
                reject(
                  new Error(
                    "Unable to determine your location."
                  )
                );
                break;

              case 3:
                reject(
                  new Error(
                    "Location request timed out."
                  )
                );
                break;

              default:
                reject(
                  new Error(
                    "Unable to get your location."
                  )
                );
            }
          },

          {
            enableHighAccuracy:
              true,

            timeout:
              15000,

            maximumAge:
              0,
          }
        );
      }
    );
  }

  /* =======================================================
     LATEST RECORD
  ======================================================= */

  const latestRecord =
    useMemo(() => {
      if (
        !attendance.length
      ) {
        return null;
      }

      return attendance[
        attendance.length - 1
      ];
    }, [attendance]);

  /* =======================================================
     CURRENT PUNCH STATUS
  ======================================================= */

  const isPunchedIn =
    latestRecord?.type ===
    "punch-in";

  const isPunchedOut =
    latestRecord?.type ===
    "punch-out";

  /* =======================================================
     RECORD TIME
  ======================================================= */

  function getRecordTime(
    record: any
  ): number | null {
    if (
      record?.createdAt
        ?.toMillis
    ) {
      return record.createdAt.toMillis();
    }

    if (
      record?.createdAt
        ?.seconds
    ) {
      return (
        record.createdAt
          .seconds * 1000
      );
    }

    if (
      record?.createdAt
        ?.toDate
    ) {
      return record.createdAt
        .toDate()
        .getTime();
    }

    return null;
  }

  /* =======================================================
     WORKING SUMMARY
  ======================================================= */

  const workingSummary =
    useMemo(() => {
      let totalWorkingMs =
        0;

      let totalBreakMs =
        0;

      let lastPunchInTime:
        | number
        | null =
        null;

      let lastPunchOutTime:
        | number
        | null =
        null;

      for (
        const record of attendance
      ) {
        const time =
          getRecordTime(
            record
          );

        if (
          time === null
        ) {
          continue;
        }

        if (
          record.type ===
          "punch-in"
        ) {
          if (
            lastPunchOutTime !==
              null &&
            lastPunchInTime ===
              null
          ) {
            const breakDuration =
              time -
              lastPunchOutTime;

            if (
              breakDuration >
              0
            ) {
              totalBreakMs +=
                breakDuration;
            }
          }

          if (
            lastPunchInTime ===
            null
          ) {
            lastPunchInTime =
              time;
          }

          continue;
        }

        if (
          record.type ===
          "punch-out"
        ) {
          if (
            lastPunchInTime !==
            null
          ) {
            const workingDuration =
              time -
              lastPunchInTime;

            if (
              workingDuration >
              0
            ) {
              totalWorkingMs +=
                workingDuration;
            }

            lastPunchInTime =
              null;
          }

          lastPunchOutTime =
            time;
        }
      }

      return {
        totalWorkingMs,

        totalBreakMs,

        currentlyWorking:
          lastPunchInTime !==
          null,

        currentPunchInTime:
          lastPunchInTime,
      };
    }, [attendance]);

  /* =======================================================
     FORMAT DURATION
  ======================================================= */

  function formatDuration(
    milliseconds: number
  ) {
    if (
      milliseconds <=
      0
    ) {
      return "0h 0m";
    }

    const totalMinutes =
      Math.floor(
        milliseconds /
          60000
      );

    const hours =
      Math.floor(
        totalMinutes /
          60
      );

    const minutes =
      totalMinutes % 60;

    return `${hours}h ${minutes}m`;
  }

  /* =======================================================
     FORMAT HISTORY TIME
  ======================================================= */

  function formatHistoryTime(
    value: any
  ) {
    if (!value) {
      return "-";
    }

    let date: Date;

    if (
      value?.toDate
    ) {
      date =
        value.toDate();
    } else {
      date =
        value instanceof
        Date
          ? value
          : new Date(
              value
            );
    }

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "-";
    }

    return date.toLocaleTimeString(
      "en-US",
      {
        hour:
          "2-digit",

        minute:
          "2-digit",
      }
    );
  }

  /* =======================================================
     FORMAT MINUTES
  ======================================================= */

  function formatHistoryMinutes(
    minutes: number
  ) {
    const safeMinutes =
      Number(minutes) ||
      0;

    if (
      safeMinutes <=
      0
    ) {
      return "0h 0m";
    }

    const hours =
      Math.floor(
        safeMinutes /
          60
      );

    const remaining =
      safeMinutes % 60;

    return `${hours}h ${remaining}m`;
  }

  /* =======================================================
     PUNCH IN
  ======================================================= */

  async function handlePunchIn() {
    if (!employee?.id) {
      toast.error(
        "Employee information missing"
      );

      return;
    }

    if (!assignment) {
      toast.error(
        "Work site and shift are not assigned."
      );

      return;
    }

    if (!site) {
      toast.error(
        "Assigned work site not found."
      );

      return;
    }

    if (!shift) {
      toast.error(
        "Assigned shift not found."
      );

      return;
    }

    if (isPunchedIn) {
      toast.error(
        "You are already punched in."
      );

      return;
    }

    try {
      setProcessing(
        true
      );

      setLocationLoading(
        true
      );

      const location =
        await getCurrentLocation();

      setLocationLoading(
        false
      );

      await punchIn({
        employeeId:
          employee.id,

        companyId:
          assignment.companyId,

        siteId:
          assignment.siteId,

        siteName:
          site.siteName,

        shiftId:
          assignment.shiftId,

        latitude:
          location.latitude,

        longitude:
          location.longitude,

        siteLatitude:
          Number(
            site.latitude
          ),

        siteLongitude:
          Number(
            site.longitude
          ),
      });

      toast.success(
        "Punch In successful"
      );

      await loadAttendanceData();

      await loadAttendanceHistory();
    } catch (
      error: any
    ) {
      console.error(
        error
      );

      toast.error(
        error?.message ||
          "Punch In failed"
      );
    } finally {
      setProcessing(
        false
      );

      setLocationLoading(
        false
      );
    }
  }

  /* =======================================================
     PUNCH OUT
  ======================================================= */

  async function handlePunchOut() {
    if (!employee?.id) {
      toast.error(
        "Employee information missing"
      );

      return;
    }

    if (!assignment) {
      toast.error(
        "Work site and shift are not assigned."
      );

      return;
    }

    if (!site) {
      toast.error(
        "Assigned work site not found."
      );

      return;
    }

    if (!shift) {
      toast.error(
        "Assigned shift not found."
      );

      return;
    }

    if (!isPunchedIn) {
      toast.error(
        "You must Punch In first."
      );

      return;
    }

    try {
      setProcessing(
        true
      );

      setLocationLoading(
        true
      );

      const location =
        await getCurrentLocation();

      setLocationLoading(
        false
      );

      await punchOut({
        employeeId:
          employee.id,

        companyId:
          assignment.companyId,

        siteId:
          assignment.siteId,

        siteName:
          site.siteName,

        shiftId:
          assignment.shiftId,

        latitude:
          location.latitude,

        longitude:
          location.longitude,

        siteLatitude:
          Number(
            site.latitude
          ),

        siteLongitude:
          Number(
            site.longitude
          ),
      });

      toast.success(
        "Punch Out successful"
      );

      await loadAttendanceData();

      await loadAttendanceHistory();
    } catch (
      error: any
    ) {
      console.error(
        error
      );

      toast.error(
        error?.message ||
          "Punch Out failed"
      );
    } finally {
      setProcessing(
        false
      );

      setLocationLoading(
        false
      );
    }
  }

  /* =======================================================
     STATUS CLASS
  ======================================================= */

  function getStatusClass(
    status: string
  ) {
    switch (
      status
    ) {
      case "Present":
        return "border-green-900 bg-green-600/20 text-green-400";

      case "Present • Weekly Off":
        return "border-yellow-900 bg-green-600/20 text-green-400";

      case "Present • Holiday":
        return "border-cyan-900 bg-green-600/20 text-green-400";

      case "Absent":
        return "border-red-900 bg-red-600/20 text-red-400";

      case "Weekly Off":
        return "border-yellow-900 bg-yellow-600/20 text-yellow-400";

      case "Holiday":
        return "border-cyan-900 bg-cyan-600/20 text-cyan-400";

      case "Leave":
        return "border-blue-900 bg-blue-600/20 text-blue-400";

      default:
        return "border-slate-700 bg-slate-800 text-slate-400";
    }
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">
        Loading attendance...
      </div>
    );
  }

  /* =======================================================
     NO ASSIGNMENT
  ======================================================= */

  if (!assignment) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <h2 className="text-xl font-bold text-white">
          Work Site Not Assigned
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Your Company Admin has not assigned
          a work site and shift yet.
        </p>
      </div>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="space-y-6">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h1 className="text-2xl font-bold text-white">
          Today's Attendance
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          {new Date().toLocaleDateString()}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">

          {/* SITE */}

          <div className="rounded-xl bg-slate-800 p-5">

            <p className="text-sm text-slate-400">
              Work Site
            </p>

            <h3 className="mt-1 text-lg font-semibold text-white">
              {site?.siteName ||
                assignment.siteName ||
                "-"}
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              {site?.address ||
                assignment.siteAddress ||
                "-"}
            </p>

          </div>

          {/* SHIFT */}

          <div className="rounded-xl bg-slate-800 p-5">

            <p className="text-sm text-slate-400">
              Shift
            </p>

            <h3 className="mt-1 text-lg font-semibold text-white">
              {shift?.name ||
                shift?.shiftName ||
                "-"}
            </h3>

            {shift && (
              <p className="mt-2 text-sm text-slate-400">
                {shift.startTime} -{" "}
                {shift.endTime}
              </p>
            )}

          </div>

        </div>

      </div>

      {/* ===================================================
          SUMMARY
      =================================================== */}

      <div className="grid gap-4 md:grid-cols-3">

        <div className="rounded-2xl bg-slate-900 p-5">

          <p className="text-sm text-slate-400">
            Current Status
          </p>

          <p
            className={`mt-2 text-xl font-bold ${
              isPunchedIn
                ? "text-green-400"
                : "text-yellow-400"
            }`}
          >
            {isPunchedIn
              ? "Punched In"
              : "Punched Out"}
          </p>

        </div>

        <div className="rounded-2xl bg-slate-900 p-5">

          <p className="text-sm text-slate-400">
            Working Time
          </p>

          <p className="mt-2 text-xl font-bold text-cyan-400">
            {formatDuration(
              workingSummary.totalWorkingMs
            )}
          </p>

        </div>

        <div className="rounded-2xl bg-slate-900 p-5">

          <p className="text-sm text-slate-400">
            Break Time
          </p>

          <p className="mt-2 text-xl font-bold text-orange-400">
            {formatDuration(
              workingSummary.totalBreakMs
            )}
          </p>

        </div>

      </div>

      {/* ===================================================
          PUNCH CARD
      =================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="text-center">

          <p className="text-sm text-slate-400">
            Attendance Status
          </p>

          <div className="mt-3">

            {isPunchedIn ? (
              <span className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white">
                Currently Punched In
              </span>
            ) : (
              <span className="rounded-full bg-yellow-600 px-4 py-2 text-sm font-semibold text-white">
                Currently Punched Out
              </span>
            )}

          </div>

        </div>

        {/* PUNCH OUT */}

        {isPunchedIn && (
          <div className="mt-8 text-center">

            <button
              type="button"
              onClick={
                handlePunchOut
              }
              disabled={
                processing
              }
              className="w-full rounded-2xl bg-red-600 px-6 py-5 text-xl font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[300px]"
            >
              {locationLoading
                ? "Getting Location..."
                : processing
                ? "Processing..."
                : "Punch Out"}
            </button>

            <p className="mt-4 text-xs text-slate-500">
              You must be within the assigned
              geofence of your work site.
            </p>

          </div>
        )}

        {/* PUNCH IN */}

        {!isPunchedIn && (
          <div className="mt-8 text-center">

            <button
              type="button"
              onClick={
                handlePunchIn
              }
              disabled={
                processing
              }
              className="w-full rounded-2xl bg-green-600 px-6 py-5 text-xl font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto md:min-w-[300px]"
            >
              {locationLoading
                ? "Getting Location..."
                : processing
                ? "Processing..."
                : attendance.length
                ? "Punch In Again"
                : "Punch In"}
            </button>

            <p className="mt-4 text-xs text-slate-500">
              Location permission is required
              to verify that you are within
              the assigned work site.
            </p>

          </div>
        )}

      </div>

      {/* ===================================================
          TODAY'S RECORDS
      =================================================== */}

      {attendance.length > 0 && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <div className="flex items-center justify-between">

            <h2 className="text-xl font-bold text-white">
              Today's Attendance Sessions
            </h2>

            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
              {Math.ceil(
                attendance.length /
                  2
              )}{" "}
              session
              {Math.ceil(
                attendance.length /
                  2
              ) !== 1
                ? "s"
                : ""}
            </span>

          </div>

          <div className="mt-4 space-y-3">

            {attendance.map(
              (
                record: any,
                index: number
              ) => {

                const isIn =
                  record.type ===
                  "punch-in";

                const time =
                  record.createdAt
                    ?.toDate
                    ? record.createdAt
                        .toDate()
                        .toLocaleTimeString()
                    : "-";

                return (
                  <div
                    key={
                      record.id ||
                      index
                    }
                    className="flex items-center justify-between rounded-xl bg-slate-800 p-4"
                  >

                    <div className="flex items-center gap-4">

                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          isIn
                            ? "bg-green-600/20 text-green-400"
                            : "bg-red-600/20 text-red-400"
                        }`}
                      >
                        {index + 1}
                      </div>

                      <div>

                        <p className="font-semibold text-white">
                          {isIn
                            ? "Punch In"
                            : "Punch Out"}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Distance from site:{" "}
                          {record.distanceFromSite ??
                            "-"}{" "}
                          meters
                        </p>

                      </div>

                    </div>

                    <div className="text-right">

                      <p
                        className={`font-semibold ${
                          isIn
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {time}
                      </p>

                      <p className="text-xs text-slate-500">
                        {record.siteName ||
                          site?.siteName ||
                          "-"}
                      </p>

                    </div>

                  </div>
                );
              }
            )}

          </div>

        </div>
      )}

      {/* ===================================================
          ATTENDANCE HISTORY
      =================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>

            <h2 className="text-xl font-bold text-white">
              Attendance History
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Monthly attendance including
              Present, Absent, Weekly Off
              and Holidays.
            </p>

          </div>

          {/* MONTH NAVIGATION */}

          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={() => {
                if (
                  historyMonth ===
                  1
                ) {
                  setHistoryMonth(
                    12
                  );

                  setHistoryYear(
                    historyYear -
                      1
                  );
                } else {
                  setHistoryMonth(
                    historyMonth -
                      1
                  );
                }
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
            >
              ←
            </button>

            <div className="min-w-[150px] rounded-xl bg-slate-800 px-5 py-2 text-center font-semibold text-white">
              {new Date(
                historyYear,
                historyMonth -
                  1,
                1
              ).toLocaleDateString(
                "en-US",
                {
                  month:
                    "long",
                  year:
                    "numeric",
                }
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (
                  historyMonth ===
                  12
                ) {
                  setHistoryMonth(
                    1
                  );

                  setHistoryYear(
                    historyYear +
                      1
                  );
                } else {
                  setHistoryMonth(
                    historyMonth +
                      1
                  );
                }
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
            >
              →
            </button>

          </div>

        </div>

        {/* =================================================
            WEEKLY OFF / HOLIDAY INFO
        ================================================= */}

        <div className="mt-5 grid gap-3 md:grid-cols-2">

          <div className="rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">

            <p className="text-xs text-slate-400">
              Admin Assigned Weekly Off
            </p>

            <p className="mt-2 font-semibold text-yellow-400">

              {weeklyOff.length ===
              0
                ? "Not configured"
                : [...weeklyOff]
                    .sort(
                      (
                        a,
                        b
                      ) =>
                        a -
                        b
                    )
                    .map(
                      (
                        day
                      ) =>
                        [
                          "Sunday",
                          "Monday",
                          "Tuesday",
                          "Wednesday",
                          "Thursday",
                          "Friday",
                          "Saturday",
                        ][day]
                    )
                    .join(
                      ", "
                    )}

            </p>

          </div>

          <div className="rounded-xl border border-cyan-900 bg-cyan-950/20 p-4">

            <p className="text-xs text-slate-400">
              Holidays This Month
            </p>

            <p className="mt-2 font-semibold text-cyan-400">

              {holidays.length ===
              0
                ? "No holidays"
                : holidays
                    .map(
                      (
                        holiday: any
                      ) =>
                        holiday.name ||
                        holiday.title ||
                        "Holiday"
                    )
                    .join(
                      ", "
                    )}

            </p>

          </div>

        </div>

        {/* =================================================
            HOLIDAY DATE LIST
        ================================================= */}

        {holidays.length >
          0 && (
          <div className="mt-4 flex flex-wrap gap-2">

            {holidays.map(
              (
                holiday: any,
                index: number
              ) => (
                <div
                  key={
                    holiday.id ||
                    `${holiday.normalizedDate}-${index}`
                  }
                  className="rounded-lg border border-cyan-900 bg-cyan-950/30 px-3 py-2"
                >

                  <p className="text-sm font-semibold text-cyan-400">
                    {holiday.name ||
                      holiday.title ||
                      "Holiday"}
                  </p>

                  <p className="text-xs text-slate-400">
                    {
                      holiday.normalizedDate
                    }
                  </p>

                </div>
              )
            )}

          </div>
        )}

        {/* =================================================
            SUMMARY
        ================================================= */}

        {historySummary && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">

            <HistorySummaryCard
              title="Present"
              value={
                historySummary.present ??
                0
              }
              className="text-green-400"
            />

            <HistorySummaryCard
              title="Absent"
              value={
                historySummary.absent ??
                0
              }
              className="text-red-400"
            />

            <HistorySummaryCard
              title="Weekly Off"
              value={
                historySummary.weeklyOff ??
                0
              }
              className="text-yellow-400"
            />

            <HistorySummaryCard
              title="Holiday"
              value={
                historySummary.holiday ??
                0
              }
              className="text-cyan-400"
            />

            <HistorySummaryCard
              title="Late"
              value={formatHistoryMinutes(
                historySummary.totalLateMinutes ||
                  0
              )}
              className="text-orange-400"
            />

            <HistorySummaryCard
              title="Early"
              value={formatHistoryMinutes(
                historySummary.totalEarlyMinutes ||
                  0
              )}
              className="text-purple-400"
            />

          </div>
        )}

        {/* =================================================
            WORKING HOURS
        ================================================= */}

        {historySummary && (
          <div className="mt-3 rounded-xl border border-cyan-900 bg-cyan-950/20 p-4">

            <p className="text-xs text-slate-400">
              Total Working Hours
            </p>

            <p className="mt-1 text-2xl font-bold text-cyan-400">
              {formatHistoryMinutes(
                historySummary.totalWorkingMinutes ||
                  0
              )}
            </p>

          </div>
        )}

        {/* =================================================
            TABLE
        ================================================= */}

        <div className="mt-6">

          {historyLoading ? (
            <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
              Loading attendance history...
            </div>
          ) : historyRecords.length ===
            0 ? (
            <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
              No attendance records found.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1000px] border-collapse">

                <thead>

                  <tr className="border-b border-slate-700 text-left text-sm text-slate-400">

                    <th className="px-4 py-4">
                      Date
                    </th>

                    <th className="px-4 py-4">
                      Day
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-4 py-4">
                      First Punch In
                    </th>

                    <th className="px-4 py-4">
                      Last Punch Out
                    </th>

                    <th className="px-4 py-4">
                      Working Hours
                    </th>

                    <th className="px-4 py-4">
                      Late
                    </th>

                    <th className="px-4 py-4">
                      Early
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {historyRecords.map(
                    (
                      record
                    ) => {

                      const displayStatus =
                        record.status;

                      return (
                        <tr
                          key={
                            record.date
                          }
                          className="border-b border-slate-800 hover:bg-slate-800/50"
                        >

                          <td className="px-4 py-4 font-medium text-white">
                            {
                              record.date
                            }
                          </td>

                          <td className="px-4 py-4 text-slate-400">
                            {
                              record.day
                            }
                          </td>

                          <td className="px-4 py-4">

                            <div className="flex flex-col items-start gap-1">

                              <span
                                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                                  displayStatus ||
                                    ""
                                )}`}
                              >
                                {
                                  displayStatus
                                }
                              </span>

                              {record.status ===
                                "Holiday" &&
                                record.holidayName && (
                                  <span className="text-xs text-cyan-500">
                                    {
                                      record.holidayName
                                    }
                                  </span>
                                )}

                              {record.status ===
                                "Absent" &&
                                record.absenceRuleApplied && (
                                  <span className="text-[10px] text-slate-500">
                                    {
                                      record.absenceRuleApplied
                                    }{" "}
                                    absence rule
                                  </span>
                                )}

                            </div>

                          </td>

                          <td className="px-4 py-4 text-green-400">
                            {formatHistoryTime(
                              record.firstPunchIn
                            )}
                          </td>

                          <td className="px-4 py-4 text-red-400">
                            {formatHistoryTime(
                              record.lastPunchOut
                            )}
                          </td>

                          <td className="px-4 py-4 font-semibold text-cyan-400">
                            {formatHistoryMinutes(
                              record.workingMinutes ||
                                0
                            )}
                          </td>

                          <td className="px-4 py-4 text-orange-400">
  {(record.lateMinutes ?? 0) > 0
    ? formatHistoryMinutes(
        record.lateMinutes ?? 0
      )
    : "-"}
</td>

<td className="px-4 py-4 text-purple-400">
  {(record.earlyMinutes ?? 0) > 0
    ? formatHistoryMinutes(
        record.earlyMinutes ?? 0
      )
    : "-"}
</td>

                        </tr>
                      );
                    }
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>

      </div>

      {/* ===================================================
          NO ATTENDANCE TODAY
      =================================================== */}

      {attendance.length ===
        0 && (
        <div className="rounded-2xl bg-slate-900 p-6 text-center">

          <p className="text-slate-400">
            No attendance recorded today.
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Use Punch In to start your
            work session.
          </p>

        </div>
      )}

    </div>
  );
}

/* =========================================================
   HISTORY SUMMARY CARD
========================================================= */

function HistorySummaryCard({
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
        className={`mt-1 text-2xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}