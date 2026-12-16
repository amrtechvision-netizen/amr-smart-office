import { NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";

export async function POST(
  request: Request
) {
  try {
    const formData =
      await request.formData();

    const file =
      formData.get("file") as File | null;

    const companyId =
      formData.get("companyId") as string | null;

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          message: "Logo file is required.",
        },
        {
          status: 400,
        }
      );
    }

    if (!companyId) {
      return NextResponse.json(
        {
          success: false,
          message: "Company ID is required.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * =====================================================
     * FILE TYPE VALIDATION
     * =====================================================
     */

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (
      !allowedTypes.includes(
        file.type
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Only JPG, PNG and WEBP images are allowed.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * =====================================================
     * FILE SIZE VALIDATION
     * =====================================================
     *
     * Maximum 2 MB
     */

    const maxSize =
      2 * 1024 * 1024;

    if (file.size > maxSize) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Logo size must be less than 2 MB.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * =====================================================
     * CONVERT FILE TO BUFFER
     * =====================================================
     */

    const bytes =
      await file.arrayBuffer();

    const buffer =
      Buffer.from(bytes);

    /*
     * =====================================================
     * UPLOAD TO CLOUDINARY
     * =====================================================
     */

    const uploadResult =
      await new Promise<any>(
        (
          resolve,
          reject
        ) => {
          const uploadStream =
            cloudinary.uploader.upload_stream(
              {
                folder:
                  `hrms/companies/${companyId}`,

                resource_type:
                  "image",

                public_id:
                  "logo",

                overwrite: true,

                transformation: [
                  {
                    width: 500,
                    height: 500,
                    crop: "limit",
                    quality:
                      "auto",
                    fetch_format:
                      "auto",
                  },
                ],
              },

              (
                error,
                result
              ) => {
                if (error) {
                  reject(error);
                } else {
                  resolve(result);
                }
              }
            );

          uploadStream.end(
            buffer
          );
        }
      );

    /*
     * =====================================================
     * RETURN CLOUDINARY URL
     * =====================================================
     */

    return NextResponse.json({
      success: true,

      message:
        "Company logo uploaded successfully.",

      url:
        uploadResult.secure_url,

      publicId:
        uploadResult.public_id,
    });
  } catch (error) {
    console.error(
      "Company logo upload failed:",
      error
    );

    return NextResponse.json(
      {
        success: false,

        message:
          "Failed to upload company logo.",
      },
      {
        status: 500,
      }
    );
  }
}