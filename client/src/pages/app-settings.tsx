import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Building2, Edit, Trash2, Eye } from "lucide-react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api";
import { extractLatLongFromUrl, generateUrlFromLatLong } from "@/lib/utils";

const departmentSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  address: z.string().min(1, "Company address is required"),
  googleMapsUrl: z.string().min(1, "Company location is required"),
  timezoneOffsetMinutes: z
    .string()
    .min(1, "Timezone offset minutes is required"),

  triggerMonthDay: z.string().min(1, "Trigger Month Day is required"),
});

type DepartmentFormData = z.infer<typeof departmentSchema>;

export default function AppSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all employees and filter by department
  const {
    data: savedSettings,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/getCompanySettings"],
    queryFn: async () => {
      try {
        const result = await apiClient.getCompanySettings({ pageSize: 500 });

        const settings: any = {};

        result?.map((obj) => {
          settings[obj.key] = obj.value;
        });

        form.setValue(
          "name",
          result.find((s) => s.key == "company.name").value
        );
        form.setValue(
          "address",
          result.find((s) => s.key == "company.address").value
        );
        form.setValue(
          "timezoneOffsetMinutes",
          result.find((s) => s.key == "timezone.offsetMinutes").value
        );
        form.setValue(
          "triggerMonthDay",
          result.find((s) => s.key == "payroll.triggerMonthDay").value
        );

        if (
          result.find((s) => s.key == "company.lat").value &&
          result.find((s) => s.key == "company.long").value
        ) {
          form.setValue(
            "googleMapsUrl",
            generateUrlFromLatLong(
              result.find((s) => s.key == "company.lat").value,
              result.find((s) => s.key == "company.long").value
            )
          );
        }

        return settings;
      } catch (error: any) {
        console.error("Error fetching employees:", error);
        return [];
      }
    },
    retry: false,
  });

  const form = useForm<DepartmentFormData>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: "",
      address: "",
      googleMapsUrl: "",
      triggerMonthDay: "",
      timezoneOffsetMinutes: "",
    },
  });

  const createDepartmentMutation = useMutation({
    mutationFn: (data: DepartmentFormData) => {
      // Send data exactly as the KMT backend expects
      const departmentData = {
        "company.name": data.name,
        "company.address": data.address,
        "payroll.triggerMonthDay": data.triggerMonthDay,
        "timezone.offsetMinutes": data.timezoneOffsetMinutes,
        ...(data.googleMapsUrl && data.googleMapsUrl.includes("@")
          ? {
              "company.lat": extractLatLongFromUrl(data.googleMapsUrl).lat,
              "company.long": extractLatLongFromUrl(data.googleMapsUrl).long,
            }
          : {}),
      };
      console.log("Sending to API:", departmentData);
      return apiClient.updateSettings({ settings: departmentData });
    },
    onSuccess: (response) => {
      toast({
        title: "Success",
        description: "Department created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DepartmentFormData) => {
    createDepartmentMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <MainLayout
        title="Departments"
        breadcrumb="Departments"
        requiredRoles={["general_manager", "hr_manager"]}
      >
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading departments...</div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout
      title="Departments"
      breadcrumb="Departments"
      requiredRoles={["general_manager", "hr_manager"]}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-black">
              Company Settings
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Manage critical company settings
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="pt-4">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company Name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter company address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="googleMapsUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Location Google Maps Url</FormLabel>
                      <FormControl>
                        <Input placeholder="Please enter location" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="triggerMonthDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payroll Trigger Month Day</FormLabel>
                      <FormControl>
                        <Input placeholder="Please enter" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="timezoneOffsetMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Timezone Offset Minutes</FormLabel>
                      <FormControl>
                        <Input placeholder="Please enter" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-2">
                  <Button
                    type="submit"
                    disabled={createDepartmentMutation.isPending}
                  >
                    {createDepartmentMutation.isPending
                      ? "Creating..."
                      : "Save"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Debug Info */}
        {error && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              Note: Unable to fetch departments from server. You can still
              create new departments.
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
