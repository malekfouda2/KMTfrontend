import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { KMTUser, FilterParams } from "@/types";
import { MainLayout } from "@/components/layout/MainLayout";
import { EmployeeTable } from "@/components/employees/EmployeeTable";
import { EmployeeFormModal } from "@/components/employees/EmployeeFormModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Plus,
  Filter,
  User,
  Mail,
  Phone,
  Calendar,
  Building,
  Briefcase,
} from "lucide-react";

export default function Employees() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [editedEmployee, setEditedEmployee] = useState<any | null>(null);

  const [filters, setFilters] = useState<any>({
    DepartmentId: "all",
    UserType: "all",
    TitleId: "all",
  });
  const [search, setSearch] = useState("");

  const { data: employees, isLoading } = useQuery({
    queryKey: ["/api/User", filters, search],
    queryFn: async () => {
      try {
        // Build proper search and filter parameters for KMT backend
        const searchParams: any = {};

        if (search.trim()) {
          searchParams.search = search.trim();
        }

        if (filters.DepartmentId && filters.DepartmentId != "all") {
          searchParams.DepartmentId = filters.DepartmentId;
        }

        if (filters.TitleId && filters.TitleId != "all") {
          searchParams.TitleId = filters.TitleId;
        }

        if (filters.UserType && filters.UserType != "all") {
          searchParams.UserType = filters.UserType;
        }

        searchParams.pageNumber = 1;
        searchParams.pageSize = 100;

        console.log("Fetching employees with params:", searchParams);
        const result = await apiClient.getUsers(searchParams);
        console.log("Users/Employees fetched:", result);

        let employees = Array.isArray(result) ? result : [];

        return employees;
      } catch (error: any) {
        console.error("Error fetching employees:", error);
        return [];
      }
    },
    retry: false,
  });

  // Fetch departments for filter dropdown
  const {
    data: departmentsData,
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useQuery({
    queryKey: ["/api/Department"],
    queryFn: async () => {
      try {
        const result = await apiClient.getDepartments();
        console.log("Departments fetched successfully:", result);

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
      } catch (error) {
        console.error("Department fetch error:", error);
        throw error;
      }
    },
    refetchOnMount: true,
  });

  // Fetch titles for filter dropdown
  const {
    data: titlesData,
    isLoading: titlesLoading,
    error: titlesError,
  } = useQuery({
    queryKey: ["/api/Title"],
    queryFn: async () => {
      console.log("Fetching titles...");
      try {
        const result = await apiClient.getTitles();
        console.log("Titles fetched successfully:", result);
        return result;
      } catch (error) {
        console.error("Title fetch error:", error);
        throw error;
      }
    },
  });

  const departments = Array.isArray(departmentsData) ? departmentsData : [];
  const titles = Array.isArray(titlesData) ? titlesData : [];

  // Debug logging
  console.log("Final departments array:", departments);
  console.log("Final titles array:", titles);
  console.log("Departments loading:", departmentsLoading);
  console.log("Titles loading:", titlesLoading);

  const handleViewEmployee = (employee: KMTUser) => {
    setSelectedEmployee(employee);
    setShowDetailsModal(true);
  };

  const clearFilters = () => {
    setFilters({
      department: "all",
      employeeType: "all",
      status: "all",
    });
    setSearch("");
  };

  const employeeList = Array.isArray(employees) ? employees : [];

  return (
    <MainLayout
      title="Employee Management"
      breadcrumb="Home"
      requiredRoles={["general_manager", "hr_manager"]}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-black">
              Employee Management
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Manage employee information and records
            </p>
          </div>
          <Button
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Employee
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <Label htmlFor="search">Search</Label>
                <Input
                  id="search"
                  placeholder="Search employees..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div>
                <Label>Department</Label>
                <Select
                  value={filters.DepartmentId}
                  onValueChange={(value) =>
                    setFilters((prev: any) => ({
                      ...prev,
                      DepartmentId: value,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    {departments.map((dept: any) => (
                      <SelectItem key={dept.id} value={String(dept.id)}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Title</Label>
                <Select
                  value={filters.TitleId}
                  onValueChange={(value) =>
                    setFilters((prev: any) => ({ ...prev, TitleId: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Titles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Titles</SelectItem>
                    {titles.map((title: any) => (
                      <SelectItem key={title.id} value={String(title.id)}>
                        {title.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>User Type</Label>
                <Select
                  value={filters.UserType}
                  onValueChange={(value) =>
                    setFilters((prev) => ({ ...prev, UserType: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Titles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Titles</SelectItem>
                    {[
                      { label: "On Site", value: "1" },
                      { label: "Remote", value: "2" },
                      { label: "Admin", value: "3" },
                    ].map((title: any) => (
                      <SelectItem key={title.value} value={String(title.value)}>
                        {title.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="w-full"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading...</p>
            </div>
          </div>
        )}

        {/* Employee Table */}
        {!isLoading && (
          <Card>
            <CardContent className="p-0">
              <EmployeeTable
                employees={employeeList}
                onViewEmployee={handleViewEmployee}
                onEditEmployee={(e) => setEditedEmployee(e)}
              />

              {employeeList.length === 0 && (
                <div className="p-6 text-center">
                  <p className="text-gray-500">No employees found</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <EmployeeFormModal open={showAddModal} onOpenChange={setShowAddModal} />
      {editedEmployee && (
        <EmployeeFormModal
          open={true}
          userData={editedEmployee}
          onOpenChange={() => setEditedEmployee(null)}
        />
      )}

      {/* Employee Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent
          className="max-w-2xl"
          style={{ maxHeight: "500px", overflow: "auto" }}
        >
          <DialogHeader className="mb-4">
            <DialogTitle>Employee Details</DialogTitle>
          </DialogHeader>
          {selectedEmployee && (
            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-gray-600" />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="flex justify-between">
                    <h3 className="m-0 text-xl font-semibold">
                      {selectedEmployee.username}
                    </h3>
                    <span>{selectedEmployee.id}</span>
                  </div>

                  <div className="flex justify-between">
                    <p className="text-gray-600">
                      {selectedEmployee.email}, {selectedEmployee.phoneNumber}
                    </p>

                    <p className="text-gray-600">
                      {selectedEmployee.createdAt
                        ? "Joined at " +
                          new Date(
                            selectedEmployee.createdAt
                          ).toLocaleDateString()
                        : ""}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center">
                      <User className="w-4 h-4 mr-2" />
                      Leave Balance
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {selectedEmployee.leaveBalances.map((leave: any) => (
                      <div key={leave.id} className="flex justify-between">
                        <span>
                          <b>{leave.leaveTypeName}</b>
                        </span>
                        <span>
                          <b>{leave.usedDays}</b> of {leave.totalDays}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm font-medium flex items-center">
                      <Building className="w-4 h-4 mr-2" />
                      Work Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <Label className="text-xs text-gray-500">
                        Workday Policy
                      </Label>
                      <p className="font-medium">
                        {selectedEmployee.workdayPolicy?.name || "N/A"}
                      </p>
                    </div>
                    <div className="flex justify-between">
                      <Label className="text-xs text-gray-500">User Type</Label>
                      <p className="font-medium">
                        {selectedEmployee.userType == 1 && "On Site"}
                        {selectedEmployee.userType == 2 && "Remote"}
                        {selectedEmployee.userType == 3 && "Admin"}
                      </p>
                    </div>
                    <div className="flex justify-between">
                      <Label className="text-xs text-gray-500">
                        Department
                      </Label>
                      <p className="font-medium">
                        {selectedEmployee.department?.name || "N/A"}
                      </p>
                    </div>
                    <div className="flex justify-between">
                      <Label className="text-xs text-gray-500">Job Title</Label>
                      <p className="font-medium">
                        {selectedEmployee.title?.name || "N/A"}
                      </p>
                    </div>
                    <div className="flex justify-between">
                      <Label className="text-xs text-gray-500">Salary</Label>
                      <p className="font-medium">
                        {selectedEmployee.baseSalary || "N/A"} EGP
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
