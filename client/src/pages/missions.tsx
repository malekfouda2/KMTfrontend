import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { apiClient } from "@/lib/api";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Select from "react-select";
import moment from "moment";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  MapPin,
  Calendar,
  User,
  Truck,
  Edit,
  Trash2,
  Loader2,
  CheckCircle,
  XCircle,
  Pen,
} from "lucide-react";
import FiltersCard from "@/components/shared/FiltersCard";
import { extractLatLongFromUrl, generateUrlFromLatLong } from "@/lib/utils";

const missionSchema = z.object({
  description: z
    .string()
    .min(1, "Description is required")
    .max(500, "Description must be 500 characters or less"),
  descriptionAr: z
    .string()
    .min(1, "Arabic description is required")
    .max(500, "Arabic description must be 500 characters or less"),
  missionDate: z.string().min(1, "Mission date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().optional(),
  location: z.string().min(1, "Location is required"),
  employeeIds: z.array(
    z.object({
      value: z.string(),
      label: z.string(),
    })
  ),
});

type MissionFormData = z.infer<typeof missionSchema>;

export default function Missions() {
  const [filters, setFilters] = useState({
    empName: "",
    startDate: "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: missionsData, isLoading } = useQuery({
    queryKey: ["/api/Mission", JSON.stringify(filters)],
    queryFn: async () => {
      try {
        const f: any = {};
        if (filters.empName) {
          f.Username = filters.empName;
        }
        if (filters.startDate) {
          f.Date = filters.startDate;
        }
        const result = await apiClient.getMissions(f);
        console.log("Missions fetched:", result);

        // Handle KMT backend response structure: { data: [...], message: "...", success: true }
        if (result && typeof result === "object" && "data" in result) {
          const responseData = (result as { data: any[] }).data;
          if (Array.isArray(responseData)) {
            return responseData;
          }
        }

        // If response is already an array, return as is
        if (Array.isArray(result)) {
          return result;
        }

        return [];
      } catch (error: any) {
        console.error("Error fetching missions:", error);
        throw error;
      }
    },
    retry: false,
  });
  const missions = Array.isArray(missionsData) ? missionsData : [];

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteMission(id),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Mission deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/Mission"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete mission",
        variant: "destructive",
      });
    },
  });
  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this mission?")) {
      deleteMutation.mutate(id.toString());
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <MainLayout title="Missions" breadcrumb="Home">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-secondary">
              Mission Management
            </h2>
            <p className="text-gray-600">Manage and track employee missions</p>
          </div>

          <MissionFormModal>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Mission
            </Button>
          </MissionFormModal>
        </div>
        <FiltersCard
          onFilterChange={(key: any, val: any) =>
            setFilters((f) => ({ ...f, [key]: val }))
          }
          onlyFilters={["empName", "startDate"]}
        />

        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading...</p>
            </div>
          </div>
        )}

        {/* Missions Table */}
        {!isLoading && (
          <Card>
            <CardHeader>
              <CardTitle>All Missions</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mission</TableHead>
                      <TableHead>Assigned To</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(missions || []).map((mission: any) => (
                      <TableRow key={mission.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium text-gray-900">
                              {mission.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {mission.description}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {mission.assignments
                            .map((a) => a.username)
                            .join(", ")}
                        </TableCell>
                        <TableCell>
                          <a
                            href={generateUrlFromLatLong(
                              mission.lat,
                              mission.long
                            )}
                            target="_blank"
                            className="flex gap-1 items-center"
                          >
                            <MapPin className="w-4 h-4 mr-1 text-gray-400" />
                            View
                          </a>
                        </TableCell>
                        <TableCell>{formatDate(mission.missionDate)}</TableCell>

                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(mission.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>

                          <MissionFormModal initialData={mission}>
                            <Button variant="outline" size="sm">
                              <Pen className="w-4 h-4" />
                            </Button>
                          </MissionFormModal>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!missions || missions.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-6">
                          <p className="text-gray-500">No missions found</p>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}

function MissionFormModal({ children, initialData }: any) {
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<MissionFormData>({
    resolver: zodResolver(missionSchema),
    defaultValues: {
      description: initialData?.description || "",
      descriptionAr: initialData?.descriptionAr || "",
      missionDate: moment(initialData?.missionDate).format("YYYY-MM-DD") || "",
      startTime: initialData?.startTime || "",
      endTime: initialData?.endTime || "",
      location: initialData?.location
        ? generateUrlFromLatLong(initialData?.lat, initialData?.long)
        : "",
      employeeIds: [],
    },
  });

  const { data: usersData } = useQuery({
    //// get REMOTE employees only
    queryKey: ["/api/Users"],
    queryFn: async () => {
      try {
        const result = await apiClient.getUsers({ UserType: 2 });
        console.log("Users fetched:", result);

        // Handle KMT backend response structure: { data: [...], message: "...", success: true }
        if (result && typeof result === "object" && "data" in result) {
          const responseData = (result as { data: any[] }).data;
          if (Array.isArray(responseData)) {
            return responseData;
          }
        }

        // If response is already an array, return as is
        if (Array.isArray(result)) {
          return result;
        }

        return [];
      } catch (error: any) {
        console.error("Error fetching users:", error);
        throw error;
      }
    },
    retry: false,
  });

  const users = Array.isArray(usersData) ? usersData : [];

  const createMissionMutation = useMutation({
    mutationFn: (mission: any) => {
      if (initialData) {
        return apiClient.updateMission(initialData.id, mission);
      } else {
        return apiClient.createMission(mission);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/Mission"] });
      setIsOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Mission saved successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: MissionFormData) => {
    const formattedData = {
      description: data.description,
      descriptionAr: data.descriptionAr,
      missionDate: new Date(data.missionDate).toISOString(),
      startTime: data.startTime,
      ...(data.endTime && {
        endTime: data.endTime,
      }),
      location: "",
      EmployeeIds: data.employeeIds.map((e) => e.value),
      lat: extractLatLongFromUrl(data.location).lat,
      long: extractLatLongFromUrl(data.location).long,
    };

    console.log("Form data before submission:", data);
    console.log("Formatted data for backend:", formattedData);

    createMissionMutation.mutate(formattedData as any);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Mission Information</DialogTitle>
          <DialogDescription>
            Fill in the details for the mission
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (English)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Mission description in English"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="descriptionAr"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Arabic)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="وصف المهمة بالعربية"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!initialData && ( /// hide in edit
              <div>
                <FormLabel>Employee</FormLabel>
                <Select
                  options={users.map((u) => ({
                    label: u.username,
                    value: u.id,
                  }))}
                  onChange={(e) => {
                    form.setValue("employeeIds", e);
                  }}
                  isMulti={true}
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="missionDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mission Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Mission location" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time (Optional)</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createMissionMutation.isPending}>
                {createMissionMutation.isPending && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Save
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
