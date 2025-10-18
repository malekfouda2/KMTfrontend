import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  Clock,
  MapPin,
  User,
  Calendar,
  CheckCircle,
  XCircle,
  Eye,
} from "lucide-react";
import { kmtApiClient } from "@/lib/kmt-api";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface CheckInOut {
  id: string;
  userId: string;
  userName: string;
  checkInAt: string;
  checkOutAt?: string;
  location?: string;
  note?: string;
  status: "CheckedIn" | "CheckedOut";
  createdAt: string;
  totalTimeInMins?: any;
}

export default function CheckInOut() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedRecord, setSelectedRecord] = useState<CheckInOut | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch check-in/out records
  const { data: checkInOutData = [], isLoading } = useQuery({
    queryKey: ["/api/CheckInOut"],
    queryFn: async () => {
      const response = await kmtApiClient.getAllCheckInOut();

      return response || [];
    },
  });

  // Update check-in/out mutation
  const updateCheckInOutMutation = useMutation({
    mutationFn: ({ id, type }: any) => kmtApiClient.approveRequest(id, type),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Check-in/out record updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/CheckInOut"] });
      setIsDetailsModalOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to update check-in/out record",
        variant: "destructive",
      });
    },
  });

  // Delete check-in/out mutation
  const deleteCheckInOutMutation = useMutation({
    mutationFn: (id: string) => kmtApiClient.deleteCheckInOut(id),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Check-in/out record deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/CheckInOut"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: "Failed to delete check-in/out record",
        variant: "destructive",
      });
    },
  });

  const handleViewDetails = (record: CheckInOut) => {
    setSelectedRecord(record);
    setIsDetailsModalOpen(true);
  };

  const handleApprove = (id: string, type: string) => {
    updateCheckInOutMutation.mutate({
      id,
      type,
    });
  };

  const handleReject = (id: string) => {
    updateCheckInOutMutation.mutate({
      id,
      data: { approved: false, rejectedAt: new Date().toISOString() },
    });
  };

  const handleDelete = (id: string) => {
    if (
      window.confirm(
        "Are you sure you want to delete this check-in/out record?"
      )
    ) {
      deleteCheckInOutMutation.mutate(id);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "CheckedIn":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            Checked In
          </Badge>
        );
      case "CheckedOut":
        return (
          <Badge variant="outline" className="bg-red-100 text-red-800">
            Checked Out
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDateTime = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM dd, yyyy HH:mm");
    } catch {
      return dateString;
    }
  };

  // Calculate statistics

  const notApprovedOvertime =
    selectedRecord?.overtimes?.filter((o) => !o.isApproved) || [];
  const notApprovedLatedArrivals =
    selectedRecord?.lateArrivals?.filter((o) => !o.isApproved) || [];

  return (
    <MainLayout title="Check In/Out Management" breadcrumb="Check In/Out">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Manage Attendance
            </h1>
            <p className="text-gray-600 mt-1">
              Review employee attendance records
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search by employee name"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="w-48">
                <Input type="date" value={"2025-08-17"} />
              </div>
              {/*<div className="w-48">
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All Status</option>
                  <option value="CheckedIn">Checked In</option>
                  <option value="CheckedOut">Checked Out</option>
                </select>
              </div>*/}
            </div>
          </CardContent>
        </Card>

        {isLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">
                Loading check-in/out records...
              </p>
            </div>
          </div>
        )}

        {!isLoading && (
          <>
            {/* Records Table */}
            <Card>
              <CardHeader>
                <CardTitle>Employees Attendance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Check-In</TableHead>
                        <TableHead>Check-Out</TableHead>
                        {/*<TableHead>Note</TableHead>*/}
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {checkInOutData.map((record: CheckInOut) => (
                        <TableRow key={record.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-medium">
                                {record.user.username?.charAt(0) || "U"}
                              </div>
                              <div>
                                <p className="font-medium">
                                  {record.user.username || "Unknown User"}
                                </p>
                                <p className="text-sm text-gray-500">
                                  ID: {record.userId}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {record.checkInAt
                              ? formatDateTime(record.checkInAt)
                              : "-"}
                            {record.checkInLat && (
                              <a
                                href={`https://www.google.com/maps?q=${record.checkInLat},${record.checkInLong}`}
                                className="text-primary block"
                                target="_blank"
                              >
                                View Location
                              </a>
                            )}
                          </TableCell>
                          <TableCell>
                            {record.checkOutAt
                              ? formatDateTime(record.checkOutAt)
                              : "-"}
                            {record.checkOutLat && (
                              <a
                                href={`https://www.google.com/maps?q=${record.checkOutLat},${record.checkOutLong}`}
                                className="text-primary block"
                                target="_blank"
                              >
                                View Location
                              </a>
                            )}
                          </TableCell>

                          {/*<TableCell>
                      <div className="max-w-32 truncate" title={record.note}>
                        {record.note || '-'}
                      </div>
                    </TableCell>*/}
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewDetails(record)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {/*<Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleApprove(record.id)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleReject(record.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <XCircle className="h-4 w-4" />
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
                {selectedRecord?.user?.username || "Unknown User"} Attendance
              </DialogTitle>
            </DialogHeader>
            {selectedRecord && (
              <div className="space-y-4 payroll-details ">
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Check-In
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedRecord.checkInAt
                      ? formatDateTime(selectedRecord.checkInAt)
                      : "-"}

                    {selectedRecord.checkInLat && (
                      <a
                        href={`https://www.google.com/maps?q=${selectedRecord.checkInLat},${selectedRecord.checkInLong}`}
                        className="text-primary block"
                        target="_blank"
                      >
                        View Location
                      </a>
                    )}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Check-Out
                  </label>
                  <p className="text-sm text-gray-900">
                    {selectedRecord.checkOutAt
                      ? formatDateTime(selectedRecord.checkOutAt)
                      : "-"}
                    {selectedRecord.checkOutLat && (
                      <a
                        href={`https://www.google.com/maps?q=${selectedRecord.checkOutLat},${selectedRecord.checkOutLong}`}
                        className="text-primary block"
                        target="_blank"
                      >
                        View Location
                      </a>
                    )}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700">
                    Actual working time
                  </label>
                  <p className="text-sm text-gray-900">
                    {(selectedRecord.totalTimeInMins
                      ? Math.round(selectedRecord.totalTimeInMins / 60)
                      : 0) + " hours"}
                  </p>
                </div>

                {selectedRecord.user && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">
                      Expected working time
                    </label>
                    <p className="text-sm text-gray-900">
                      {(new Date(
                        "2025-09-20T" +
                          selectedRecord.user.workdayPolicy.endTime +
                          ":00"
                      ).getTime() -
                        new Date(
                          "2025-09-20T" +
                            selectedRecord.user.workdayPolicy.startTime +
                            ":00"
                        ).getTime()) /
                        1000 /
                        60 /
                        60}{" "}
                      hours
                    </p>
                  </div>
                )}

                {(notApprovedLatedArrivals?.[0] ||
                  notApprovedOvertime?.[0]) && (
                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={() =>
                        handleApprove(
                          notApprovedLatedArrivals?.[0]?.id ||
                            notApprovedOvertime?.[0]?.id,
                          notApprovedLatedArrivals?.[0]
                            ? "LateArrival"
                            : "OverTime"
                        )
                      }
                      className="flex-1"
                      disabled={updateCheckInOutMutation.isPending}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />

                      {notApprovedLatedArrivals?.[0] ? "Add Penalty" : ""}

                      {selectedRecord?.user?.userType == 2 && //// remotly-working emps take 'money' bonus
                      notApprovedOvertime?.[0]
                        ? "Add Bonus"
                        : ""}
                      {selectedRecord?.user?.userType != 2 && //// on-site emps take leave-balance with the overtime they work
                      notApprovedOvertime?.[0]
                        ? "Approve overtime"
                        : ""}
                    </Button>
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
