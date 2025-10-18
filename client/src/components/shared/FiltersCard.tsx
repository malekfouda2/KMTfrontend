import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function FiltersCard({
  onFilterChange,
  status_options,
  onlyFilters,
}: any) {
  const showFilter = (filter) => {
    return !onlyFilters || (onlyFilters && onlyFilters.includes(filter));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Filter</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4">
          {showFilter("empName") && (
            <div className="flex-1">
              <label>Employee</label>
              <Input
                placeholder="Search by employee name"
                onChange={(e) => onFilterChange("empName", e.target.value)}
              />
            </div>
          )}

          {showFilter("startDate") && (
            <div className="w-48">
              <label>Start date</label>
              <Input
                type="date"
                onChange={(e) => onFilterChange("startDate", e.target.value)}
              />
            </div>
          )}
          {showFilter("endDate") && (
            <div className="w-48">
              <label>End date</label>
              <Input
                type="date"
                onChange={(e) => onFilterChange("endDate", e.target.value)}
              />
            </div>
          )}
          {showFilter("status") && (
            <div className="w-48">
              <label>Status</label>

              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                onChange={(e) => onFilterChange("status", e.target.value)}
              >
                <option value="">All Status</option>

                {!status_options && (
                  <>
                    <option value="applied">Applied</option>
                    <option value="pending">Pending</option>
                  </>
                )}

                {status_options &&
                  status_options.map((op: any) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
