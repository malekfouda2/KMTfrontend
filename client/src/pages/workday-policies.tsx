import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Building2,
  Edit,
  Trash2,
  Eye,
  File,
  BookText,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@radix-ui/react-checkbox";

const policySchema = z.object({
  name: z.string().min(1, "Name is required"),
  startTime: z.string().min(1, "Start Time is required"),
  endTime: z.string().min(1, "End Time is required"),
  breakDurationMinutes: z.string().min(1, "Break Duration is required"),
  gracePeriodMinutes: z.string().min(1, "Grace Period is required"),
  workingDays: z.array(z.string()).min(1, "Working Days is required"),
});

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

type PolicyFormData = z.infer<typeof policySchema>;

export default function WorkdayPolicies() {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedPolicy, setSelectedPolicy] = useState<any | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    data: policies = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/WorkdayPolicy"],
    queryFn: async () => {
      try {
        const result = await apiClient.getWorkdayPolicies();
        console.log("data fetched:", result);

        // API client automatically extracts data from KMT response structure
        return Array.isArray(result) ? result : [];
      } catch (error: any) {
        console.error("Error fetching:", error);
        return [];
      }
    },
    retry: false,
  });

  const form = useForm<any>({
    resolver: zodResolver(policySchema),
    defaultValues: {
      name: "",
      startTime: null,
      endTime: null,
      breakDurationMinutes: "60",
      gracePeriodMinutes: "15", /// minutes can arrive after it without getting penalty
      workingDays: [],
    },
  });

  const createPolicyMutation = useMutation({
    mutationFn: (data: PolicyFormData) => {
      // Send data exactly as the KMT backend expect

      console.log("Sending to API:", data);

      const formData = {
        name: data.name,
        startTime: data.startTime,
        endTime: data.endTime, ///
        breakDurationMinutes: parseInt(data.breakDurationMinutes) || 60,
        gracePeriodMinutes: parseInt(data.gracePeriodMinutes) || 15, /// minutes can arrive after it without getting penalty
        workingDays: data.workingDays,
        offDays: DAYS.filter((d) => !data.workingDays.includes(d)),
      };

      console.log("Sending to API:", formData);
      return apiClient.createWorkdayPolicy(formData);
    },
    onSuccess: (response) => {
      console.log("created successfully:", response);
      toast({
        title: "Success",
        description: "Policy created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/WorkdayPolicy"] });
      setIsAddModalOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      console.error("creation error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    createPolicyMutation.mutate(data);
  };

  const handleViewPolicy = (policy: any) => {
    setSelectedPolicy(policy);
    setIsViewModalOpen(true);
  };

  return (
    <MainLayout
      title="Workday Policies"
      breadcrumb="Workday Policies"
      requiredRoles={["general_manager", "hr_manager"]}
    >
      {!isLoading && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-black">
                Workday Policies
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Manage organizational workday policies
              </p>
            </div>
            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
              <DialogTrigger asChild>
                <Button className="w-full sm:w-auto">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Policy
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Policy</DialogTitle>
                </DialogHeader>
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
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex" style={{ gap: "15px" }}>
                      <FormField
                        control={form.control}
                        name="startTime"
                        render={({ field }) => (
                          <FormItem style={{ flex: "1" }}>
                            <FormLabel>Start Time</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                placeholder="Enter start time"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="endTime"
                        render={({ field }) => (
                          <FormItem style={{ flex: "1" }}>
                            <FormLabel>End Time</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                placeholder="Enter end time"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="flex" style={{ gap: "15px" }}>
                      <FormField
                        control={form.control}
                        name="breakDurationMinutes"
                        render={({ field }) => (
                          <FormItem style={{ flex: "1" }}>
                            <FormLabel>Break Duration</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter break duration"
                                type="number"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="gracePeriodMinutes"
                        render={({ field }) => (
                          <FormItem style={{ flex: "1" }}>
                            <FormLabel>Grace Period (minutes)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter grace period"
                                type="number"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="workingDays"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Working Days</FormLabel>

                          <div className="flex flex-wrap">
                            {DAYS.map((day: any) => (
                              <div
                                className="flex mb-1"
                                style={{ width: "50%" }}
                              >
                                <input
                                  onClick={() => {
                                    const selectedArr =
                                      form.getValues().workingDays;
                                    if (selectedArr.includes(day)) {
                                      form.setValue(
                                        "workingDays",
                                        selectedArr.filter((d: any) => d != day)
                                      );
                                    } else {
                                      form.setValue("workingDays", [
                                        ...selectedArr,
                                        day,
                                      ]);
                                    }
                                  }}
                                  checked={form
                                    .getValues()
                                    .workingDays.includes(day)}
                                  className="me-1"
                                  type="checkbox"
                                />

                                {day}
                              </div>
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsAddModalOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createPolicyMutation.isPending}
                      >
                        {createPolicyMutation.isPending
                          ? "Creating..."
                          : "Create New"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Debug Info */}
          {error && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                Note: Unable to fetch data from server.
              </p>
            </div>
          )}

          {/* Policies Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {policies.map((policy: any) => (
              <Card
                key={policy.id}
                className="hover:shadow-lg transition-shadow"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <BookText className="w-8 h-8 text-blue-600" />
                    <Badge variant="secondary">
                      {policy.usersCount || 0} employees
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-bold text-black">
                    {policy.name}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewPolicy(policy)}
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {policies.length === 0 && !isLoading && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Building2 className="w-12 h-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {error ? "Unable to load policies" : "No policies found"}
                </h3>
                <p className="text-gray-500 mb-4">
                  {error
                    ? "There was an issue connecting to the server."
                    : "Get started by creating your first policy."}
                </p>
                <Button onClick={() => setIsAddModalOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add New
                </Button>
              </CardContent>
            </Card>
          )}

          {/* View Details Modal */}
          <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
            <DialogContent className=" max-h-[80vh] overflow-auto">
              <DialogHeader>
                <DialogTitle>Policy Details</DialogTitle>
              </DialogHeader>
              {selectedPolicy && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">Name</p>
                    <p className="font-medium">{selectedPolicy.name}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="font-medium">Start Time</p>
                    <p className="font-medium">{selectedPolicy.startTime}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="font-medium">End Time</p>
                    <p className="font-medium">{selectedPolicy.endTime}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="font-medium">Break Duration</p>
                    <p className="font-medium">
                      {selectedPolicy.breakDurationMinutes} mins
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="font-medium">Grace Period</p>
                    <p className="font-medium">
                      {selectedPolicy.gracePeriodMinutes} mins
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="font-medium">Working Days</p>
                    <p className="font-medium">
                      {selectedPolicy.workingDays.join(", ")}
                    </p>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      )}
      {isLoading && (
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      )}
    </MainLayout>
  );
}
