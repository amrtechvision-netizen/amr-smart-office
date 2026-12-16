import { z } from "zod";

/**
 * =========================================================
 * LEAVE TYPE SCHEMA
 * =========================================================
 */

export const leaveTypeSchema =
  z.object({
    name: z
      .string()
      .trim()
      .min(
        2,
        "Leave type name must be at least 2 characters."
      ),

    code: z
      .string()
      .trim()
      .min(
        1,
        "Leave type code is required."
      )
      .max(
        10,
        "Leave type code cannot exceed 10 characters."
      ),

    days: z
      .number({
        error:
          "Leave days must be a number.",
      })
      .min(
        0,
        "Leave days cannot be negative."
      ),

    carryForward:
      z.boolean(),

    status: z.enum([
      "Active",
      "Inactive",
    ]),
  });

export type LeaveTypeFormData =
  z.infer<
    typeof leaveTypeSchema
  >;

/**
 * =========================================================
 * LEAVE REQUEST SCHEMA
 * =========================================================
 */

export const leaveRequestSchema =
  z
    .object({
      leaveTypeId: z
        .string()
        .min(
          1,
          "Please select a leave type."
        ),

      startDate: z
        .string()
        .min(
          1,
          "Start date is required."
        ),

      endDate: z
        .string()
        .min(
          1,
          "End date is required."
        ),

      reason: z
        .string()
        .trim()
        .min(
          3,
          "Reason must be at least 3 characters."
        )
        .max(
          500,
          "Reason cannot exceed 500 characters."
        ),
    })
    .refine(
      (data) =>
        data.endDate >=
        data.startDate,
      {
        message:
          "End date cannot be before start date.",
        path: [
          "endDate",
        ],
      }
    );

export type LeaveRequestFormData =
  z.infer<
    typeof leaveRequestSchema
  >;