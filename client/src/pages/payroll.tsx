import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  User,
  Calendar,
  CheckCircle,
  XCircle,
  Plus,
  Edit,
  Trash2,
  Eye,
} from "lucide-react";
import { kmtApiClient } from "@/lib/kmt-api";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import FiltersCard from "@/components/shared/FiltersCard";

interface Payroll {
  id: string;
  userId: string;
  userName: string;
  month: number;
  year: number;
  basicSalary: number;
  totalBonuses: number;
  totalPenalties: number;
  overtimeAmount: number;
  deductions: number;
  netSalary: number;
  status: string;
  toBePaidAmount: number;
  paid: boolean;
  paidAt?: string;
  createdAt: string;
}

const PayrollStatus = {
  Pending: "2",
  Paid: "1",
  Cancelled: "4",
};

export default function Payroll() {
  const [filters, setFilters] = useState({
    empName: "",
    startDate: "",
    endDate: "",
    status: "",
  });
  const [selectedPayroll, setSelectedPayroll] = useState<Payroll | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch payrolls
  const { data: payrollsRes = {}, isLoading } = useQuery({
    queryKey: ["/api/Payroll", JSON.stringify(filters) || ""],
    queryFn: async () => {
      const f: any = {};
      f.UserQuery = filters.empName;
      f.FromDate = filters.startDate;
      f.ToDate = filters.endDate;
      f.PayrollStatus = filters.status;

      const response = await kmtApiClient.getPayrolls(f);
      return response || [];
    },
  });

  const payrolls = payrollsRes.items || [];

  const changePayrollStatusMutation = useMutation({
    mutationFn: (data: any) => kmtApiClient.changePayrollStatus(data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Payroll Updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/Payroll"] });
      setCheckedPayrolls([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to change status",
        variant: "destructive",
      });
    },
  });

  const [checkedPayrolls, setCheckedPayrolls] = useState([]);
  function handleChageStatus(Status: any) {
    changePayrollStatusMutation.mutate({
      Status,
      Ids: checkedPayrolls,
    });
  }

  const handleViewDetails = (payroll: Payroll) => {
    setSelectedPayroll(payroll);
    setIsDetailsModalOpen(true);
  };

  /*const handleEditPayroll = (payroll: Payroll) => {
    setEditingPayroll(payroll);
    setIsEditModalOpen(true);
  };

  const handleCreatePayroll = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const data = {
      userId: formData.get("userId"),
      month: parseInt(formData.get("month") as string),
      year: parseInt(formData.get("year") as string),
      basicSalary: parseFloat(formData.get("basicSalary") as string),
      totalBonuses: parseFloat(formData.get("totalBonuses") as string) || 0,
      totalPenalties: parseFloat(formData.get("totalPenalties") as string) || 0,
      overtimeAmount: parseFloat(formData.get("overtimeAmount") as string) || 0,
      deductions: parseFloat(formData.get("deductions") as string) || 0,
      status: formData.get("status"),
    };
    createPayrollMutation.mutate(data);
  };

  const handleUpdatePayroll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPayroll) return;

    const formData = new FormData(e.target as HTMLFormElement);
    const data = {
      userId: formData.get("userId"),
      month: parseInt(formData.get("month") as string),
      year: parseInt(formData.get("year") as string),
      basicSalary: parseFloat(formData.get("basicSalary") as string),
      totalBonuses: parseFloat(formData.get("totalBonuses") as string) || 0,
      totalPenalties: parseFloat(formData.get("totalPenalties") as string) || 0,
      overtimeAmount: parseFloat(formData.get("overtimeAmount") as string) || 0,
      deductions: parseFloat(formData.get("deductions") as string) || 0,
      status: formData.get("status"),
    };
    updatePayrollMutation.mutate({ id: editingPayroll.id, data });
  };

  const handleDelete = (id: string) => {
    if (
      window.confirm("Are you sure you want to delete this payroll record?")
    ) {
      deletePayrollMutation.mutate(id);
    }
  };

  const handleUpdateAmount = (id: string, amount: number) => {
    updatePayrollAmountMutation.mutate({ id, amount });
  };*/

  const getStatusBadge = (status: number) => {
    const s = status.toString();

    switch (s) {
      case "2":
        return (
          <Badge
            variant="outline"
            className="bg-yellow-500 text-white border-0"
          >
            Pending
          </Badge>
        );
      case "1":
        return (
          <Badge
            variant="secondary"
            className="bg-green-500 text-white border-0"
          >
            Paid
          </Badge>
        );

      case "4":
        return (
          <Badge variant="outline" className="bg-red-500 text-white border-0 ">
            Hold
          </Badge>
        );
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM dd, yyyy HH:mm");
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const sumAmounts = (amountsArr: any) => {
    return formatCurrency(amountsArr.reduce((acc, obj) => acc + obj.value, 0));
  };

  const formatDate = (date: string) => {
    const month = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const d = new Date(date);
    return month[d.getMonth()] + " " + d.getFullYear();
  };

  // Calculate statistics
  const totalPayrolls = 0;
  const paidPayrolls = 0;
  const pendingPayrolls = 0;

  return (
    <MainLayout title="Payroll Management" breadcrumb="Payroll">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Payroll Management
            </h1>
            <p className="text-gray-600 mt-1">
              Manage employee payroll and salary processing
            </p>
          </div>
        </div>

        {/* Filters */}
        <FiltersCard
          onFilterChange={(key: any, val: any) =>
            setFilters((f) => ({ ...f, [key]: val }))
          }
          status_options={Object.entries(PayrollStatus).map(([key, value]) => ({
            label: key,
            value,
          }))}
        />

        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading payroll records...</p>
            </div>
          </div>
        )}

        {!isLoading && (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Total Payrolls
                      </p>
                      <p className="text-2xl font-bold text-gray-900">
                        {totalPayrolls}
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Paid</p>
                      <p className="text-2xl font-bold text-green-600">
                        {paidPayrolls}
                      </p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">
                        Pending
                      </p>
                      <p className="text-2xl font-bold text-yellow-600">
                        {pendingPayrolls}
                      </p>
                    </div>
                    <XCircle className="h-8 w-8 text-yellow-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Hold</p>
                      <p className="text-2xl font-bold text-red-600">
                        {pendingPayrolls}
                      </p>
                    </div>
                    <XCircle className="h-8 w-8 text-red-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Payrolls Table */}
            <Card>
              <CardHeader>
                <CardTitle>Payrolls</CardTitle>
                {checkedPayrolls.length > 0 && (
                  <div className="flex gap-3 items-center mt-3">
                    {checkedPayrolls.length} Payrolls Selected
                    <Button
                      onClick={() => handleChageStatus("1")}
                      className="bg-success"
                    >
                      Pay
                    </Button>
                    <Button
                      onClick={() => handleChageStatus("4")}
                      className="bg-red-700"
                    >
                      Hold
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Month</TableHead>
                        <TableHead>Total Amount</TableHead>
                        {/*<TableHead>Bonuses</TableHead>
                  <TableHead>Penalties</TableHead>
                  <TableHead>Net Salary</TableHead>*/}
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payrolls.map((payroll: Payroll) => (
                        <TableRow key={payroll.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div>
                                <p className="font-medium">
                                  <input
                                    className="mr-2"
                                    type="checkbox"
                                    onChange={(e) => {
                                      const isChecked =
                                        checkedPayrolls.includes(payroll.id);
                                      if (isChecked) {
                                        setCheckedPayrolls(
                                          checkedPayrolls.filter(
                                            (p) => p != payroll.id
                                          )
                                        );
                                      } else {
                                        setCheckedPayrolls([
                                          ...(checkedPayrolls || []),
                                          payroll.id,
                                        ]);
                                      }
                                    }}
                                  />

                                  {payroll.userName || "Unknown User"}
                                </p>
                                <p className="text-sm text-gray-500">
                                  ID: {payroll.userId}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span>{formatDate(payroll.createdAt)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium">
                              {formatCurrency(payroll.toBePaidAmount)}
                            </span>
                          </TableCell>
                          {/*<TableCell>
                      <span className="text-green-600">{formatCurrency(payroll.totalBonuses)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-red-600">{formatCurrency(payroll.totalPenalties)}</span>
                    </TableCell>
                    <TableCell>
                      <span className="font-bold text-blue-600">{formatCurrency(payroll.netSalary)}</span>
                    </TableCell>*/}
                          <TableCell>
                            {getStatusBadge(payroll.payrollStatus)}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDetails(payroll)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {/*<Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditPayroll(payroll)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(payroll.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>*/}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Details Modal */}
        <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                Payroll #{selectedPayroll?.id.slice(0, 20)}
              </DialogTitle>
            </DialogHeader>
            {selectedPayroll && (
              <div className="space-y-4 payroll-details">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Employee
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedPayroll.userName || "Unknown User"}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Month
                  </label>
                  <p className="text-sm text-gray-900">
                    {formatDate(selectedPayroll.createdAt)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Salary
                  </label>
                  <p className="text-sm text-gray-900">
                    {formatCurrency(selectedPayroll.baseSalary)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Total Bonuses
                  </label>
                  <p className="text-sm text-green-600">
                    {sumAmounts(selectedPayroll.bonuses)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Total Penalties
                  </label>
                  <p className="text-sm text-red-600">
                    {sumAmounts(selectedPayroll.penalties)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Total Amount
                  </label>
                  <p className="text-sm text-gray-900">
                    {formatCurrency(selectedPayroll.toBePaidAmount)}
                  </p>
                </div>
                {/*<div>
                  <label className="text-sm font-medium text-gray-700">
                    Overtime Amount
                  </label>
                  <p className="text-sm text-gray-900">
                    {formatCurrency(selectedPayroll.overtimeAmount)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Deductions
                  </label>
                  <p className="text-sm text-gray-900">
                    {formatCurrency(selectedPayroll.deductions)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Net Salary
                  </label>
                  <p className="text-sm font-bold text-blue-600">
                    {formatCurrency(selectedPayroll.netSalary)}
                  </p>
                </div>*/}
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <div className="mt-1">
                    {getStatusBadge(selectedPayroll.payrollStatus)}
                  </div>
                </div>
                {selectedPayroll.paidAt && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Paid At
                    </label>
                    <p className="text-sm text-gray-900">
                      {formatDateTime(selectedPayroll.paidAt)}
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
