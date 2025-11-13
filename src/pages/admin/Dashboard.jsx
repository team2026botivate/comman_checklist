"use client";

import { useState, useEffect } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  ListTodo,
  Users,
  AlertTriangle,
  Filter,
  X,
  Search,
} from "lucide-react";
import AdminLayout from "../../components/layout/AdminLayout.jsx";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function AdminDashboard() {
  const [dashboardType, setDashboardType] = useState("checklist");
  const [taskView, setTaskView] = useState("recent");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterStaff, setFilterStaff] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  const [filterDepartment, setFilterDepartment] = useState("all");
  const [filterName, setFilterName] = useState("all");

  // 'total', 'completed', 'pending', 'overdue', 'notDone'
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupData, setPopupData] = useState([]);
  const [popupType, setPopupType] = useState("");
  const [popupFilters, setPopupFilters] = useState({
    search: "",
    department: "all",
    givenBy: "all",
    name: "all",
  });




  const handleCardClick = (type) => {
    setPopupType(type);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filteredTasks = [];

    if (type === 'total') {
      filteredTasks = [...departmentData.allTasks];
    } else if (type === 'completed') {
      filteredTasks = departmentData.allTasks.filter(task =>
        task.status === 'completed'
      );
    } else if (type === 'pending') {
      if (dashboardType === 'delegation') {
        filteredTasks = departmentData.allTasks.filter(task => {
          if (task.status === 'completed') return false;
          return true;
        });
      } else {
        filteredTasks = departmentData.allTasks.filter(task =>
          task.status !== 'completed'
        );
      }
    } else if (type === 'overdue') {
      filteredTasks = departmentData.allTasks.filter(task => {
        if (task.status === 'completed') return false;
        const taskDate = parseDateFromDDMMYYYY(task.taskStartDate);
        if (!taskDate) return false;
        return taskDate < today;
      });
    } else if (type === 'notDone') {
      filteredTasks = departmentData.allTasks.filter(task => {
        const statusColumnValue = task.notDoneStatus;
        return statusColumnValue === 'Not Done' || statusColumnValue === 'not done';
      });
    } else if (type === 'upcoming') {
      // NEW: Updated upcoming tasks filter logic
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      console.log("Filtering upcoming tasks:");
      console.log("Today:", today);
      console.log("Tomorrow:", tomorrow);

      filteredTasks = departmentData.allTasks.filter(task => {
        const taskDate = parseDateFromDDMMYYYY(task.taskStartDate);

        // Check if task date is today or tomorrow
        const isTargetDate = taskDate && (
          taskDate.getTime() === today.getTime() ||
          taskDate.getTime() === tomorrow.getTime()
        );

        // Check if task is incomplete (Column K is null/empty)
        const isIncomplete = task.status !== 'completed';

        console.log("Task ID:", task.id,
          "Date:", task.taskStartDate,
          "Status:", task.status,
          "Is target date:", isTargetDate,
          "Is incomplete:", isIncomplete);

        // Show only incomplete tasks with today or tomorrow dates
        return isTargetDate && isIncomplete;
      });

      console.log("Filtered upcoming tasks count:", filteredTasks.length);
    }


    // Apply department and name filters
    filteredTasks = filteredTasks.filter(task => {
      const deptMatch = filterDepartment === "all" || task.department === filterDepartment;
      const nameMatch = filterName === "all" || task.assignedTo === filterName;
      return deptMatch && nameMatch;
    });

    console.log("Final filtered tasks for popup:", filteredTasks.length);
    setPopupData(filteredTasks);

    setPopupFilters({
      search: "",
      department: "all",
      givenBy: "all",
      name: "all",
    });

    setPopupOpen(true);
  };



  const handlePopupFilterChange = (filterType, value) => {
    setPopupFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  const getFilteredPopupData = () => {
    return popupData.filter(task => {
      const searchMatch = !popupFilters.search ||
        (task.title && task.title.toLowerCase().includes(popupFilters.search.toLowerCase())) ||
        (task.id && task.id.toString().includes(popupFilters.search));

      const deptMatch = popupFilters.department === "all" || task.department === popupFilters.department;
      const nameMatch = popupFilters.name === "all" || task.assignedTo === popupFilters.name;

      return searchMatch && deptMatch && nameMatch;
    });
  };


  // State for department data
  const [departmentData, setDepartmentData] = useState({
    allTasks: [],
    staffMembers: [],
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    upcomingTasks: 0,
    completionRate: 0,
    barChartData: [],
    pieChartData: [],
    // Add new counters for delegation mode
    completedRatingOne: 0,
    completedRatingTwo: 0,
    completedRatingThreePlus: 0,
    notDoneTasks: 0,
  });

  // Store the current date for overdue calculation
  const [currentDate, setCurrentDate] = useState(new Date());

  // New state for date range filtering
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: "",
    filtered: false,
  });

  // State to store filtered statistics
  const [filteredDateStats, setFilteredDateStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
  });

  // Helper function to format date from ISO format to DD/MM/YYYY
  const formatLocalDate = (isoDate) => {
    if (!isoDate) return "";
    const date = new Date(isoDate);
    return formatDateToDDMMYYYY(date);
  };

  // Function to filter tasks by date range
  const filterTasksByDateRange = () => {
    // Validate dates
    if (!dateRange.startDate || !dateRange.endDate) {
      alert("Please select both start and end dates");
      return;
    }

    const startDate = new Date(dateRange.startDate);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(dateRange.endDate);
    endDate.setHours(23, 59, 59, 999);

    if (startDate > endDate) {
      alert("Start date must be before end date");
      return;
    }

    let tasksToFilter = departmentData.allTasks;
    if (filterStaff !== "all") {
      tasksToFilter = tasksToFilter.filter(
        (task) => task.assignedTo === filterStaff
      );
    }

    // Then filter tasks within the date range from the already staff-filtered tasks
    const filteredTasks = tasksToFilter.filter((task) => {
      const taskStartDate = parseDateFromDDMMYYYY(task.taskStartDate);
      if (!taskStartDate) return false;

      return taskStartDate >= startDate && taskStartDate <= endDate;
    });

    // Count statistics
    let totalTasks = filteredTasks.length;
    let completedTasks = 0;
    let pendingTasks = 0;
    let overdueTasks = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    filteredTasks.forEach((task) => {
      if (task.status === "completed") {
        completedTasks++;
      } else {
        // Task is not completed
        pendingTasks++; // All incomplete tasks count as pending

        if (task.status === "overdue") {
          overdueTasks++; // Only past dates (excluding today) count as overdue
        }
      }
    });

    // Calculate completion rate
    const completionRate =
      totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

    // Update filtered stats
    setFilteredDateStats({
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completionRate,
    });

    // Set filtered flag to true
    setDateRange((prev) => ({ ...prev, filtered: true }));
  };

  // Format date as DD/MM/YYYY
  const formatDateToDDMMYYYY = (date) => {
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Parse DD/MM/YYYY to Date object
  const parseDateFromDDMMYYYY = (dateStr) => {
    if (!dateStr || typeof dateStr !== "string") return null;
    const parts = dateStr.split("/");
    if (parts.length !== 3) return null;
    return new Date(parts[2], parts[1] - 1, parts[0]);
  };

  // Function to check if a date is in the past
  const isDateInPast = (dateStr) => {
    const date = parseDateFromDDMMYYYY(dateStr);
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  // Function to check if a date is today
  const isDateToday = (dateStr) => {
    const date = parseDateFromDDMMYYYY(dateStr);
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date.getTime() === today.getTime();
  };

  // Function to check if a date is tomorrow
  const isDateTomorrow = (dateStr) => {
    const date = parseDateFromDDMMYYYY(dateStr);
    if (!date) return false;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return date.getTime() === tomorrow.getTime();
  };

  // Function to check if a date is in the future (from tomorrow onwards)
  const isDateFuture = (dateStr) => {
    const date = parseDateFromDDMMYYYY(dateStr);
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date > today;
  };

  // Safe access to cell value
  const getCellValue = (row, index) => {
    if (!row || !row.c || index >= row.c.length) return null;
    const cell = row.c[index];
    return cell && "v" in cell ? cell.v : null;
  };

  const parseGoogleSheetsDate = (dateStr) => {
    if (!dateStr) return "";

    // Debug log for date parsing
    // console.log(`Parsing date: "${dateStr}" (type: ${typeof dateStr})`);

    if (typeof dateStr === "string" && dateStr.startsWith("Date(")) {
      // Updated regex to handle Google Sheets Date(year,month,day,hour,minute,second) format
      // This will match both Date(year,month,day) and Date(year,month,day,hour,minute,second)
      const match = /Date\((\d+),(\d+),(\d+)(?:,\d+,\d+,\d+)?\)/.exec(dateStr);
      if (match) {
        const year = parseInt(match[1], 10);
        const month = parseInt(match[2], 10); // 0-indexed in Google's format
        const day = parseInt(match[3], 10);

        // Format as DD/MM/YYYY
        const formatted = `${day.toString().padStart(2, "0")}/${(month + 1)
          .toString()
          .padStart(2, "0")}/${year}`;
        // console.log(`Converted Google Sheets date to: ${formatted}`);
        return formatted;
      }
    }

    // If it's already in DD/MM/YYYY format, return as is
    if (
      typeof dateStr === "string" &&
      dateStr.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)
    ) {
      // Normalize to DD/MM/YYYY format
      const parts = dateStr.split("/");
      const day = parts[0].padStart(2, "0");
      const month = parts[1].padStart(2, "0");
      const year = parts[2];
      const normalized = `${day}/${month}/${year}`;
      // console.log(`Normalized date to: ${normalized}`);
      return normalized;
    }

    // Handle Date objects
    if (dateStr instanceof Date && !isNaN(dateStr.getTime())) {
      const formatted = formatDateToDDMMYYYY(dateStr);
      // console.log(`Converted Date object to: ${formatted}`);
      return formatted;
    }

    // If we get here, try to parse as a date and format
    try {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) {
        const formatted = formatDateToDDMMYYYY(date);
        // console.log(`Parsed generic date to: ${formatted}`);
        return formatted;
      }
    } catch (e) {
      console.error("Error parsing date:", e);
    }

    // Return original if parsing fails
    // console.log(`Failed to parse date, returning original: ${dateStr}`);
    return dateStr;
  };

  // Modified fetch function to support both checklist and delegation
  const fetchDepartmentData = async () => {
    // For delegation mode, always use "DELEGATION" sheet
    // For checklist mode, use "Checklist" as default sheet
    const sheetName =
      dashboardType === "delegation" ? "DELEGATION" : "Checklist";

    try {
      // Debug: Log which sheet we're fetching
      // console.log(`Fetching data for dashboard type: ${dashboardType}, sheet: ${sheetName}`);

      const response = await fetch(
        `https://docs.google.com/spreadsheets/d/${sessionStorage.getItem(
          "userSheetId"
        )}/gviz/tq?tqx=out:json&sheet=${sheetName}`
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch ${sheetName} sheet data: ${response.status}`
        );
      }

      const text = await response.text();
      const jsonStart = text.indexOf("{");
      const jsonEnd = text.lastIndexOf("}");
      const jsonString = text.substring(jsonStart, jsonEnd + 1);
      const data = JSON.parse(jsonString);

      // Get current user details
      const username = sessionStorage.getItem("username");
      const userRole = sessionStorage.getItem("role");

      // Initialize counters
      let totalTasks = 0;
      let completedTasks = 0;
      let pendingTasks = 0;
      let overdueTasks = 0;

      // Add new counters for delegation mode
      let completedRatingOne = 0;
      let completedRatingTwo = 0;
      let completedRatingThreePlus = 0;
      let notDoneTasks = 0;

      // Monthly data for bar chart
      const monthlyData = {
        Jan: { completed: 0, pending: 0 },
        Feb: { completed: 0, pending: 0 },
        Mar: { completed: 0, pending: 0 },
        Apr: { completed: 0, pending: 0 },
        May: { completed: 0, pending: 0 },
        Jun: { completed: 0, pending: 0 },
        Jul: { completed: 0, pending: 0 },
        Aug: { completed: 0, pending: 0 },
        Sep: { completed: 0, pending: 0 },
        Oct: { completed: 0, pending: 0 },
        Nov: { completed: 0, pending: 0 },
        Dec: { completed: 0, pending: 0 },
      };

      // Status data for pie chart
      const statusData = {
        Completed: 0,
        Pending: 0,
        Overdue: 0,
        notDone: 0,
        Upcoming: 0,
      };

      // Staff tracking map
      const staffTrackingMap = new Map();

      // Get today's date for comparison (only used for checklist mode)
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Get tomorrow's date for comparison (only used for checklist mode)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      // Process row data
      const processedRows = data.table.rows
        .map((row, rowIndex) => {
          // Skip header row
          if (rowIndex === 0) return null;

          // Debug: Log row processing for first few rows
          if (rowIndex <= 5) {
            // console.log(`Processing row ${rowIndex + 1} (sheet row ${rowIndex + 1}):`, row);
          }

          // For non-admin users, filter by username in Column E (index 4) - "Name"
          const assignedTo = getCellValue(row, 4) || "Unassigned";
          const isUserMatch =
            userRole === "admin" ||
            assignedTo.toLowerCase() === username.toLowerCase();

          // If not a match and not admin, skip this row
          if (!isUserMatch) {
            // if (rowIndex <= 5) console.log(`Row ${rowIndex + 1}: Skipped due to user mismatch`);
            return null;
          }

          // Check column B for valid task row - "Task ID"
          const taskId = getCellValue(row, 1); // Column B (index 1)

          // Debug: Log task ID for first few rows
          if (rowIndex <= 5) {
            // console.log(`Row ${rowIndex + 1}: taskId="${taskId}" (type: ${typeof taskId})`);
          }

          // More lenient validation - allow any non-empty value as task ID
          if (
            taskId === null ||
            taskId === undefined ||
            taskId === "" ||
            (typeof taskId === "string" && taskId.trim() === "")
          ) {
            // if (rowIndex <= 5) console.log(`Row ${rowIndex + 1}: Skipped due to empty/null task ID`);
            return null;
          }

          // Convert task ID to string for consistency
          const taskIdStr = String(taskId).trim();

          // Get task start date from Column G (index 6) - "Task Start Date"
          let taskStartDateValue = getCellValue(row, 6);
          const taskStartDate = taskStartDateValue
            ? parseGoogleSheetsDate(String(taskStartDateValue))
            : "";

          // Debug: Log task start date for first few rows
          if (rowIndex <= 5) {
            // console.log(`Row ${rowIndex + 1}: taskStartDateValue="${taskStartDateValue}", parsed="${taskStartDate}"`);
          }

          // UPDATED: Different date filtering logic for delegation vs checklist
          if (dashboardType === "delegation") {
            // For DELEGATION mode: Process ALL tasks with valid task IDs, no date filtering
            if (
              !taskId ||
              taskId === null ||
              taskId === undefined ||
              taskId === "" ||
              (typeof taskId === "string" && taskId.trim() === "")
            ) {
              if (rowIndex <= 5)
                console.log(
                  `Row ${rowIndex + 1
                  }: Skipped due to invalid task ID in delegation mode`
                );
              return null;
            }
          } else {
            // For CHECKLIST mode: Keep existing date filtering logic
            const taskStartDateObj = parseDateFromDDMMYYYY(taskStartDate);

            // Process tasks that have a valid start date and are due up to tomorrow (include tomorrow's tasks)
            if (!taskStartDateObj || taskStartDateObj > tomorrow) {
              if (rowIndex <= 5)
                console.log(
                  `Row ${rowIndex + 1
                  }: Skipped due to invalid/far future date (beyond tomorrow)`
                );
              return null; // Skip tasks beyond tomorrow
            }
          }

          if (dashboardType === "checklist") {
            const statusColumnValue = getCellValue(row, 12); // Column M (index 12)
            if (statusColumnValue === "Not Done") {
              notDoneTasks++;
              statusData.notDone++;
            }
          }

          // Get completion data based on dashboard type
          let completionDateValue, completionDate;
          if (dashboardType === "delegation") {
            // For delegation: Column L (index 11) - "Actual"
            completionDateValue = getCellValue(row, 11);
          } else {
            // For checklist: Column K (index 10) - "Actual"
            completionDateValue = getCellValue(row, 10);
          }


          completionDate = completionDateValue
            ? parseGoogleSheetsDate(String(completionDateValue))
            : "";

          // Debug: Log completion date for first few rows
          if (rowIndex <= 5) {
            // console.log(`Row ${rowIndex + 1}: completionDateValue="${completionDateValue}", parsed="${completionDate}"`);
          }

          // Track staff details
          if (!staffTrackingMap.has(assignedTo)) {
            staffTrackingMap.set(assignedTo, {
              name: assignedTo,
              totalTasks: 0,
              completedTasks: 0,
              pendingTasks: 0,
              progress: 0,
            });
          }

          // Get additional task details
          const taskDescription = getCellValue(row, 5) || "Untitled Task"; // Column F - "Task Description"
          const frequency = getCellValue(row, 7) || "one-time"; // Column H - "Freq"
          // Status determination - already correct for both modes
          let status = "pending";
          if (completionDate && completionDate !== "") {
            status = "completed";
          } else if (isDateInPast(taskStartDate) && !isDateToday(taskStartDate)) {
            status = "overdue";
          } else {
            status = "pending";
          }


          // Debug: Log status determination for first few rows
          if (rowIndex <= 5) {
            // console.log(`Row ${rowIndex + 1}: status="${status}", completionDate="${completionDate}", dashboardType="${dashboardType}"`);
          }

          const department = getCellValue(row, 2) || "";

          // console.log("Department",department);

          const taskObj = {
            id: taskIdStr,
            title: taskDescription,
            assignedTo,
            department,
            taskStartDate,
            dueDate: taskStartDate,
            status,
            frequency,
            notDoneStatus: dashboardType === "checklist" ? getCellValue(row, 12) : null, // Column M
          };

          

          // Update staff member totals
          const staffData = staffTrackingMap.get(assignedTo);
          staffData.totalTasks++;

          // UPDATED: Count for dashboard cards - different logic for delegation vs checklist
          if (dashboardType === "delegation") {
            // For DELEGATION mode: Count ALL valid tasks, no date restrictions
            totalTasks++;

            if (status === "completed") {
              completedTasks++;
              staffData.completedTasks++;
              statusData.Completed++;

              // For delegation mode, count by rating
              const ratingValue = getCellValue(row, 17); // Column R - "Pending Color Code"
              if (ratingValue === 1) {
                completedRatingOne++;
              } else if (ratingValue === 2) {
                completedRatingTwo++;
              } else if (ratingValue > 2) {
                completedRatingThreePlus++;
              }

              // Update monthly data for completed tasks
              const completedMonth = parseDateFromDDMMYYYY(completionDate);
              if (completedMonth) {
                const monthName = completedMonth.toLocaleString("default", {
                  month: "short",
                });
                if (monthlyData[monthName]) {
                  monthlyData[monthName].completed++;
                }
              }
            } else {
              // Task is not completed - apply counting logic for both modes
              staffData.pendingTasks++;

              if (isDateInPast(taskStartDate) && !isDateToday(taskStartDate)) {
                // Past dates (excluding today) = overdue
                overdueTasks++;
                statusData.Overdue++;
              }

              // All incomplete tasks (including overdue + today) = pending
              pendingTasks++;
              statusData.Pending++;

              // Update monthly data for pending tasks
              const monthName = (
                dashboardType === "delegation" ? new Date() : today
              ).toLocaleString("default", { month: "short" });
              if (monthlyData[monthName]) {
                monthlyData[monthName].pending++;
              }
            }
          } else {
            // For CHECKLIST mode: Keep existing logic with date restrictions
            const taskStartDateObj = parseDateFromDDMMYYYY(taskStartDate);
            const shouldCountInStats = taskStartDateObj <= today;

            if (shouldCountInStats) {
              totalTasks++;

              if (status === "completed") {
                completedTasks++;
                staffData.completedTasks++;
                statusData.Completed++;

                // Update monthly data for completed tasks
                const completedMonth = parseDateFromDDMMYYYY(completionDate);
                if (completedMonth) {
                  const monthName = completedMonth.toLocaleString("default", {
                    month: "short",
                  });
                  if (monthlyData[monthName]) {
                    monthlyData[monthName].completed++;
                  }
                }
              } else {
                staffData.pendingTasks++;

                if (
                  isDateInPast(taskStartDate) &&
                  !isDateToday(taskStartDate)
                ) {
                  // Past dates (excluding today) = overdue
                  overdueTasks++;
                  statusData.Overdue++;
                }

                // All incomplete tasks (including overdue + today) = pending
                pendingTasks++;
                statusData.Pending++;

                // Update monthly data for pending tasks
                const monthName = today.toLocaleString("default", {
                  month: "short",
                });
                if (monthlyData[monthName]) {
                  monthlyData[monthName].pending++;
                }
              }
            }
          }

          return taskObj;
        })
        .filter((task) => task !== null);

      // Calculate completion rate
      const completionRate =
        totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : 0;

      // Convert monthly data to chart format
      const barChartData = Object.entries(monthlyData).map(([name, data]) => ({
        name,
        completed: data.completed,
        pending: data.pending,
      }));

      // Convert status data to pie chart format
      const pieChartData = [
        { name: "Completed", value: statusData.Completed, color: "#22c55e" },
        { name: "Pending", value: statusData.Pending, color: "#facc15" },
        { name: "Overdue", value: statusData.Overdue, color: "#ef4444" },
        { name: "Not Done", value: statusData.notDone, color: "#f97316" },
        { name: "Upcoming", value: statusData.Upcoming, color: "#a855f7" },
      ];
      // fetchDepartmentData function mein counting section ke baad (line ~750 ke aas paas) yeh add karo:
      console.log('All tasks statuses:', departmentData.allTasks.map(t => ({ id: t.id, status: t.status })));
      // Process staff tracking map
      const staffMembers = Array.from(staffTrackingMap.values()).map(
        (staff) => {
          const progress =
            staff.totalTasks > 0
              ? Math.round((staff.completedTasks / staff.totalTasks) * 100)
              : 0;

          return {
            id: staff.name.replace(/\s+/g, "-").toLowerCase(),
            name: staff.name,
            email: `${staff.name
              .toLowerCase()
              .replace(/\s+/g, ".")}@example.com`,
            totalTasks: staff.totalTasks,
            completedTasks: staff.completedTasks,
            pendingTasks: staff.pendingTasks,
            progress,
          };
        }
      );
      // Calculate upcoming tasks (current date and current date + 1, with null Column K)
      const todayForUpcoming = new Date();
      todayForUpcoming.setHours(0, 0, 0, 0);
      const tomorrowForUpcoming = new Date(todayForUpcoming);
      tomorrowForUpcoming.setDate(todayForUpcoming.getDate() + 1);

      const upcomingTasksCount = processedRows.filter(task => {
        const taskDate = parseDateFromDDMMYYYY(task.taskStartDate);

        // Check if task date is today or tomorrow
        const isTargetDate = taskDate && (
          taskDate.getTime() === todayForUpcoming.getTime() ||
          taskDate.getTime() === tomorrowForUpcoming.getTime()
        );

        // Check if task is incomplete (Column K is null/empty - status !== 'completed')
        const isIncomplete = task.status !== 'completed';

        return isTargetDate && isIncomplete;
      }).length;
statusData.Upcoming = upcomingTasksCount;

      // Update department data state
      setDepartmentData({
        allTasks: processedRows,
        staffMembers,
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        upcomingTasks: upcomingTasksCount,
        completionRate,
        barChartData,
        pieChartData,
        completedRatingOne,
        completedRatingTwo,
        completedRatingThreePlus,
        notDoneTasks,
      });
    } catch (error) {
      console.error(`Error fetching ${sheetName} sheet data:`, error);
    }
  };

  useEffect(() => {
    fetchDepartmentData();
  }, [dashboardType, , filterDepartment, filterName]);

  // When dashboard loads, set current date
  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  // Filter tasks based on the filter criteria
  const filteredTasks = departmentData.allTasks.filter((task) => {
    // Filter by department
    if (filterDepartment !== "all" && task.department !== filterDepartment)
      return false;

    // Filter by name
    if (filterName !== "all" && task.assignedTo !== filterName) return false;

    // Filter by status
    if (filterStatus !== "all" && task.status !== filterStatus) return false;

    // Filter by staff
    if (filterStaff !== "all" && task.assignedTo !== filterStaff) return false;

    // Filter by search query
    if (searchQuery && searchQuery.trim() !== "") {
      const query = searchQuery.toLowerCase().trim();

      if (
        typeof task.title === "string" &&
        task.title.toLowerCase().includes(query)
      ) {
        return true;
      }

      if (
        (typeof task.id === "string" &&
          task.id.toLowerCase().includes(query)) ||
        (typeof task.id === "number" && task.id.toString().includes(query))
      ) {
        return true;
      }

      if (
        typeof task.assignedTo === "string" &&
        task.assignedTo.toLowerCase().includes(query)
      ) {
        return true;
      }

      return false;
    }

    return true;
  });

  // UPDATED: Get tasks by view with updated delegation logic
  const getTasksByView = (view) => {
    const viewFilteredTasks = filteredTasks.filter((task) => {
      // Skip completed tasks in all views
      if (task.status === "completed") return false;

      // Apply date-based filtering
      const taskStartDate = parseDateFromDDMMYYYY(task.taskStartDate);
      if (!taskStartDate) return false;

      switch (view) {
        case "recent":
          if (dashboardType === "delegation") {
            // For DELEGATION: Show only today's tasks (pending only)
            return isDateToday(task.taskStartDate);
          } else {
            // For CHECKLIST: Show tasks due today (pending only)
            return isDateToday(task.taskStartDate);
          }
        case "upcoming":
          if (dashboardType === "delegation") {
            // For DELEGATION: Show all future tasks (from tomorrow onwards, excluding today)
            return isDateFuture(task.taskStartDate);
          } else {
            // For CHECKLIST: Show tasks due tomorrow only
            return isDateTomorrow(task.taskStartDate);
          }
        case "overdue":
          if (dashboardType === "delegation") {
            // For DELEGATION: Show all past date pending tasks (excluding today)
            return (
              isDateInPast(task.taskStartDate) &&
              !isDateToday(task.taskStartDate)
            );
          } else {
            // For CHECKLIST: Show tasks with start dates in the past (excluding today)
            return (
              isDateInPast(task.taskStartDate) &&
              !isDateToday(task.taskStartDate)
            );
          }
        default:
          return true;
      }
    });

    return viewFilteredTasks;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "completed":
        return "bg-green-500 hover:bg-green-600 text-white";
      case "pending":
        return "bg-amber-500 hover:bg-amber-600 text-white";
      case "overdue":
        return "bg-red-500 hover:bg-red-600 text-white";
      default:
        return "bg-gray-500 hover:bg-gray-600 text-white";
    }
  };

  const getFrequencyColor = (frequency) => {
    switch (frequency) {
      case "one-time":
        return "bg-gray-500 hover:bg-gray-600 text-white";
      case "daily":
        return "bg-blue-500 hover:bg-blue-600 text-white";
      case "weekly":
        return "bg-purple-500 hover:bg-purple-600 text-white";
      case "fortnightly":
        return "bg-indigo-500 hover:bg-indigo-600 text-white";
      case "monthly":
        return "bg-orange-500 hover:bg-orange-600 text-white";
      case "quarterly":
        return "bg-amber-500 hover:bg-amber-600 text-white";
      case "yearly":
        return "bg-emerald-500 hover:bg-emerald-600 text-white";
      default:
        return "bg-gray-500 hover:bg-gray-600 text-white";
    }
  };

  const TasksCompletionChart = () => {
    // Filter out "Not Done" for delegation mode
    const chartData =
      dashboardType === "delegation"
        ? departmentData.pieChartData.filter((item) => item.name !== "Not Done")
        : departmentData.pieChartData;

    // Custom label to show percentage

const renderCustomLabel = ({
  cx,
  cy,
  midAngle,
  innerRadius,
  outerRadius,
  percent,
  value, // ADD THIS to get the actual count
}) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
  const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));

  // Only show label if value is greater than 0
  if (value === 0) return null;

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      className="font-bold text-sm"
    >
      {/* Show count AND percentage */}
      <tspan x={x} dy="0">{value}</tspan>
      <tspan x={x} dy="1.2em">({(percent * 100).toFixed(0)}%)</tspan>
    </text>
  );
};


    return (
      <ResponsiveContainer width="100%" height={350}>
        <PieChart>
          <defs>
            {/* Gradient definitions for more attractive colors */}
            <linearGradient id="completedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
              <stop offset="100%" stopColor="#059669" stopOpacity={1} />
            </linearGradient>
            <linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity={1} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={1} />
            </linearGradient>
            <linearGradient id="overdueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={1} />
              <stop offset="100%" stopColor="#dc2626" stopOpacity={1} />
            </linearGradient>
            <linearGradient id="notDoneGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity={1} />
              <stop offset="100%" stopColor="#ea580c" stopOpacity={1} />
            </linearGradient>
             <linearGradient id="upcomingGradient" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stopColor="#a855f7" stopOpacity={1} />
    <stop offset="100%" stopColor="#9333ea" stopOpacity={1} />
  </linearGradient>
          </defs>
         


          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomLabel}
            innerRadius={70}
            outerRadius={140}
            paddingAngle={3}
            dataKey="value"
            animationBegin={0}
            animationDuration={800}
          >
          {chartData.map((entry, index) => {
  let fillColor = entry.color;
  if (entry.name === "Completed") fillColor = "url(#completedGradient)";
  if (entry.name === "Pending") fillColor = "url(#pendingGradient)";
  if (entry.name === "Overdue") fillColor = "url(#overdueGradient)";
  if (entry.name === "Not Done") fillColor = "url(#notDoneGradient)";
  if (entry.name === "Upcoming") fillColor = "url(#upcomingGradient)";  // ADD THIS

  return (
    <Cell
      key={`cell-${index}`}
      fill={fillColor}
      stroke="#fff"
      strokeWidth={4}
      style={{
        filter: "drop-shadow(0px 2px 4px rgba(0,0,0,0.1))",
        cursor: "pointer",
      }}
    />
  );
})}

          </Pie>

          {/* <Tooltip 
          contentStyle={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            padding: '20px'
          }}
          itemStyle={{
            color: '#374151',
            fontWeight: '600'
          }}
          formatter={(value, name) => [`${value} tasks`, name]}
        /> */}

          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            iconSize={12}
            wrapperStyle={{
              paddingTop: "20px",
              fontSize: "14px",
              fontWeight: "500",
            }}
            formatter={(value, entry) => (
              <span style={{ color: "#374151", marginLeft: "4px" }}>
                {value} ({entry.payload.value})
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    );
  };


  const getFilteredStats = () => {
    const filtered = departmentData.allTasks.filter((task) => {
      const deptMatch = filterDepartment === "all" || task.department === filterDepartment;
      const nameMatch = filterName === "all" || task.assignedTo === filterName;
      return deptMatch && nameMatch;
    });

    const total = filtered.length;
    const completed = filtered.filter((t) => t.status === "completed").length;
    const pending = filtered.filter((t) => t.status === "pending").length;
    const overdue = filtered.filter((t) => t.status === "overdue").length;

    // Add upcoming calculation
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayAfterTomorrow = new Date(today);
    dayAfterTomorrow.setDate(today.getDate() + 2);

    const upcoming = filtered.filter((task) => {
      const taskDate = parseDateFromDDMMYYYY(task.taskStartDate);
      return taskDate > today && taskDate <= dayAfterTomorrow;
    }).length;

    const rate = total > 0 ? ((completed / total) * 100).toFixed(1) : 0;

    return { total, completed, pending, overdue, upcoming, rate };
  };


  const displayStats = getFilteredStats();

  return (
    // <AdminLayout>
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight text-purple-500">
          Admin Dashboard
        </h1>
        <div className="flex items-center gap-2">
          {/* Dashboard Type Selection */}
          <select
            value={dashboardType}
            onChange={(e) => {
              setDashboardType(e.target.value);
            }}
            className="w-[140px] rounded-md border border-purple-200 p-2 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            <option value="checklist">Checklist</option>
            <option value="delegation">Delegation</option>
          </select>

          {/* Department Filter */}
          <select
            value={filterDepartment}
            onChange={(e) => {
              setFilterDepartment(e.target.value);
              setFilterName("all"); // Reset name filter when department changes
            }}
            className="w-[140px] rounded-md border border-purple-200 p-2 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            <option value="all">All Departments</option>
            {Array.from(
              new Set(
                departmentData.allTasks
                  .map((task) => task.department || "")
                  .filter(Boolean)
              )
            ).map((dept, index) => (
              <option key={index} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Name Filter */}
          <select
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            className="w-[140px] rounded-md border border-purple-200 p-2 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
          >
            <option value="all">All Names</option>
            {Array.from(
              new Set(
                departmentData.allTasks
                  .filter(
                    (task) =>
                      filterDepartment === "all" ||
                      task.department === filterDepartment
                  )
                  .map((task) => task.assignedTo || "")
                  .filter(Boolean)
              )
            ).map((name, index) => (
              <option key={index} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">


        <div className="rounded-lg border border-l-4 border-l-blue-500 shadow-md hover:shadow-lg transition-all bg-white" onClick={() => handleCardClick('total')}>
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-blue-50 to-blue-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-blue-700">Total Tasks</h3>
            <ListTodo className="h-4 w-4 text-blue-500" />
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-blue-700">
              {displayStats.total}
            </div>
            <p className="text-xs text-blue-600">
              {dashboardType === "delegation"
                ? "All tasks in delegation sheet"
                : "Total tasks in checklist (up to today)"}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-all bg-white" onClick={() => handleCardClick('completed')}>
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-green-50 to-green-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-green-700">
              {dashboardType === "delegation"
                ? "Completed Once"
                : "Completed Tasks"}
            </h3>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-green-700">
              {dashboardType === "delegation"
                ? departmentData.completedRatingOne
                : departmentData.completedTasks}
            </div>
            <p className="text-xs text-green-600">
              {dashboardType === "delegation"
                ? "Tasks completed once"
                : "Total completed till date"}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-l-4 border-l-amber-500 shadow-md hover:shadow-lg transition-all bg-white" onClick={() => handleCardClick('pending')}>
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-amber-50 to-amber-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-amber-700">
              {dashboardType === "delegation"
                ? "Completed Twice"
                : "Pending Tasks"}
            </h3>
            {dashboardType === "delegation" ? (
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
            ) : (
              <Clock className="h-4 w-4 text-amber-500" />
            )}
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-amber-700">
              {dashboardType === "delegation"
                ? departmentData.completedRatingTwo
                : departmentData.pendingTasks}
            </div>
            <p className="text-xs text-amber-600">
              {dashboardType === "delegation"
                ? "Tasks completed twice"
                : "Including today + overdue"}
            </p>
          </div>
        </div>

        <div
          className={`${dashboardType === "delegation" && "hidden"
            } rounded-lg border border-l-4 border-l-amber-500 shadow-md hover:shadow-lg transition-all bg-white`}

          onClick={() => handleCardClick('notDone')}
        >
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-amber-50 to-amber-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-amber-700">
              {dashboardType === "delegation" ? "Completed Twice" : "Not Done"}
            </h3>
            {dashboardType === "delegation" ? (
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
            ) : (
              <Clock className="h-4 w-4 text-amber-500" />
            )}
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-amber-700">
              {dashboardType === "delegation"
                ? departmentData.completedRatingTwo
                : departmentData.notDoneTasks}
            </div>
            <p className="text-xs text-amber-600">
              {dashboardType === "delegation"
                ? "Tasks completed twice"
                : "Tasks marked as Not Done"}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-l-4 border-l-red-500 shadow-md hover:shadow-lg transition-all bg-white" onClick={() => handleCardClick('overdue')}>
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-red-50 to-red-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-red-700">
              {dashboardType === "delegation"
                ? "Completed 3+ Times"
                : "Overdue Tasks"}
            </h3>
            {dashboardType === "delegation" ? (
              <CheckCircle2 className="h-4 w-4 text-red-500" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-500" />
            )}
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-red-700">
              {dashboardType === "delegation"
                ? departmentData.completedRatingThreePlus
                : departmentData.overdueTasks}
            </div>
            <p className="text-xs text-red-600">
              {dashboardType === "delegation"
                ? "Tasks completed 3+ times"
                : "Past due (excluding today)"}
            </p>
          </div>
        </div>

        {/* Upcoming Tasks Card - ADD THIS */}
        <div className="rounded-lg border border-l-4 border-l-purple-500 shadow-md hover:shadow-lg transition-all bg-white" onClick={() => handleCardClick('upcoming')}>
          <div className="flex flex-row items-center justify-between space-y-0 pb-2 bg-gradient-to-r from-purple-50 to-purple-100 rounded-tr-lg p-4">
            <h3 className="text-sm font-medium text-purple-700">Upcoming Tasks</h3>
            <Clock className="h-4 w-4 text-purple-500" />
          </div>
          <div className="p-4">
            <div className="text-3xl font-bold text-purple-700">
              {departmentData.upcomingTasks}
            </div>
            <p className="text-xs text-purple-600">
              Next 2 days tasks
            </p>
          </div>
        </div>





      </div>





      <div className="lg:col-span-3 rounded-lg border border-purple-200 shadow-md bg-white">
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100 p-4">
          <h3 className="text-purple-700 font-medium">Task Status</h3>
          <p className="text-purple-600 text-sm">
            Distribution of tasks by status
          </p>
        </div>
        <div className="p-4 mb-20 sm:mb-10">
          <TasksCompletionChart />
        </div>
      </div>



      {popupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-xl w-11/12 max-w-6xl h-5/6 flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-bold text-purple-700">
                {popupType.charAt(0).toUpperCase() + popupType.slice(1)} Tasks Details
              </h2>
              <button
                onClick={() => setPopupOpen(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

           {/* Filters - Similar to AccountDataPage */}
<div className="p-4 border-b bg-gray-50">
  <div className="flex flex-wrap gap-4 items-center">
    {/* Search */}
    <div className="relative">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
      <input
        type="text"
        placeholder="Search tasks..."
        value={popupFilters.search}
        onChange={(e) => handlePopupFilterChange('search', e.target.value)}
        className="pl-10 pr-4 py-2 border border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
      />
    </div>

    {/* Department Filter */}
    <select
      value={popupFilters.department}
      onChange={(e) => handlePopupFilterChange('department', e.target.value)}
      className="border border-purple-200 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
    >
      <option value="all">All Departments</option>
      {Array.from(new Set(popupData.map(task => task.department).filter(Boolean))).map(dept => (
        <option key={dept} value={dept}>{dept}</option>
      ))}
    </select>

    {/* Name Filter */}
    <select
      value={popupFilters.name}
      onChange={(e) => handlePopupFilterChange('name', e.target.value)}
      className="border border-purple-200 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
    >
      <option value="all">All Names</option>
      {Array.from(new Set(popupData.map(task => task.assignedTo).filter(Boolean))).map(name => (
        <option key={name} value={name}>{name}</option>
      ))}
    </select>

    {/* ADD CLEAR BUTTON HERE */}
    <button
      onClick={() => setPopupFilters({
        search: "",
        department: "all",
        givenBy: "all",
        name: "all",
      })}
      className="px-4 py-2 bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200 transition-colors font-medium flex items-center gap-2"
    >
      <X size={16} />
      Clear Filters
    </button>

    <h1 className="text-blue-800 font-medium">
      Total Tasks: {getFilteredPopupData().length}
    </h1>
  </div>
</div>

      
          {/* Table Content - Responsive: Cards on mobile, Table on desktop */}
<div className="flex-1 overflow-auto">
  {/* Desktop Table View */}
  <div className="hidden md:block">
    <table className="min-w-full divide-y divide-gray-200">
      <thead className="bg-gray-50 sticky top-0">
        <tr>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Task ID</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Given By</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Date</th>
          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {getFilteredPopupData().map(task => (
          <tr key={task.id} className="hover:bg-gray-50">
            <td className="px-6 py-4 text-sm text-gray-900">{task.id}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{task.department}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{/* Given By data */}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{task.assignedTo}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{task.title}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{task.taskStartDate}</td>
            <td className="px-6 py-4 text-sm text-gray-500">{task.frequency}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>

  {/* Mobile Card View */}
  <div className="md:hidden space-y-4 p-4">
    {getFilteredPopupData().map(task => (
      <div key={task.id} className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-xs font-medium text-gray-500">Task ID</span>
            <p className="text-sm font-semibold text-gray-900">{task.id}</p>
          </div>
          <span className={`px-2 py-1 text-xs rounded-full ${
            task.frequency === 'daily' ? 'bg-blue-100 text-blue-700' :
            task.frequency === 'weekly' ? 'bg-purple-100 text-purple-700' :
            task.frequency === 'monthly' ? 'bg-orange-100 text-orange-700' :
            'bg-gray-100 text-gray-700'
          }`}>
            {task.frequency}
          </span>
        </div>

        <div>
          <span className="text-xs font-medium text-gray-500">Description</span>
          <p className="text-sm text-gray-900 mt-1">{task.title}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-xs font-medium text-gray-500">Department</span>
            <p className="text-sm text-gray-900">{task.department}</p>
          </div>
          <div>
            <span className="text-xs font-medium text-gray-500">Assigned To</span>
            <p className="text-sm text-gray-900">{task.assignedTo}</p>
          </div>
        </div>

        <div>
          <span className="text-xs font-medium text-gray-500">Start Date</span>
          <p className="text-sm text-gray-900">{task.taskStartDate}</p>
        </div>
      </div>
    ))}
  </div>
</div>

          </div>
        </div>
      )}


      {/* here bellow code */}
    </div>
  );
}


