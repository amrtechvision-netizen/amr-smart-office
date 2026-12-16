"use client";

import {
  getCompanyAdminById,
  updateCompanyAdmin,
} from "@/services/adminService";

import toast from "react-hot-toast";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FormLabel from "@/components/ui/FormLabel";

export default function EditAdminForm() {

  const params = useParams();

  const adminId = params.adminId as string;

  const [loading, setLoading] = useState(false);

  const [name, setName] = useState("");

  const [phone, setPhone] = useState("");

  const [status, setStatus] =
    useState<"Active" | "Inactive">("Active");

  useEffect(() => {
  loadAdmin();
}, []);

async function loadAdmin() {
  const admin =
    await getCompanyAdminById(adminId);

  if (!admin) return;

  setName(admin.name);
  setPhone(admin.phone);
  setStatus(admin.status);
}

  async function handleSave() {
  try {
    setLoading(true);

    await updateCompanyAdmin(adminId, {
      name,
      phone,
      status,
    });

    toast.success(
      "Admin Updated Successfully"
    );

  } catch (error) {
    console.error(error);

    toast.error(
      "Update Failed"
    );

  } finally {
    setLoading(false);
  }
}

  return (

    <Card>

      <h2 className="mb-6 text-2xl font-bold">
        Edit Company Admin
      </h2>

      <div className="space-y-5">

        <div>

          <FormLabel
            htmlFor="name"
            label="Full Name"
            required
          />

          <Input
            id="name"
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
          />

        </div>

        <div>

          <FormLabel
            htmlFor="phone"
            label="Phone"
            required
          />

          <Input
            id="phone"
            value={phone}
            onChange={(e) =>
              setPhone(e.target.value)
            }
          />

        </div>

        <div>

          <FormLabel
            htmlFor="status"
            label="Status"
          />

          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as "Active" | "Inactive")
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3"
          >
            <option>Active</option>
            <option>Inactive</option>
          </select>

        </div>

        <Button
          loading={loading}
          onClick={handleSave}
        >
          Save Changes
        </Button>

      </div>

    </Card>

  );

}