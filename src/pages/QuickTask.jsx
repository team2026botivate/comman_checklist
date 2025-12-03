



"use client";
import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { Search, ChevronDown, Filter } from "lucide-react";
import AdminLayout from "../components/layout/AdminLayout";
import DelegationPage from "./delegation-data";

export default function QuickTask() {
  const [tasks, setTasks] = useState([]);
  const [delegationTasks, setDelegationTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [delegationLoading, setDelegationLoading] = useState(false);
  const [userLoading, setUserLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [activeTab, setActiveTab] = useState("checklist");
  const [nameFilter, setNameFilter] = useState("");
  const [freqFilter, setFreqFilter] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState({
    name: false,
    frequency: false,
  });


  const [selectedRows, setSelectedRows] = useState(new Set());
const [editingRows, setEditingRows] = useState(new Set());
const [editedData, setEditedData] = useState({});
const [submitting, setSubmitting] = useState(false);


const CONFIG = {
  SHEET_ID: "1Yb87lKHrQddhGZ5pLGUwYn6aKhE_yxCwnuuf47tmA3A", // Fixed sheet ID
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec", // Use Apps Script URL
  WHATSAPP_SHEET: "master",
  CHECKLIST_SHEET: "Unique", 
  DELEGATION_SHEET: "Delegation",
  PAGE_CONFIG: {
    title: "Admin Task Management",
    description: "Admin access - showing all tasks",
  },
};



// Auto-detect current user from login session and get role from master sheet
const fetchCurrentUser = useCallback(async () => {
  try {
    setUserLoading(true);
    setError(null);

    // Get user data from your login system (sessionStorage)
    const loggedInUsername = sessionStorage.getItem("username");

    if (!loggedInUsername) {
      throw new Error("No user logged in. Please log in to access tasks.");
    }

    // Use the same Apps Script URL as login with master sheet parameter
    const masterDataUrl = `${CONFIG.APPS_SCRIPT_URL}?sheet=master&action=fetch`;
    
    const response = await fetch(masterDataUrl);
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    const result = await response.json();
    
    if (!result.success) {
      throw new Error(result.error || "Failed to fetch master data");
    }

    const data = result.data;
    let foundUser = null;

    if (data && Array.isArray(data)) {
      // Loop through rows (skip headers) - same logic as your login
      for (let i = 1; i < data.length; i++) {
        const row = data[i];
        
        if (!row || row.length < 4) continue;

        // Loop through all user columns starting from index 4
        // Every user has 5 columns: userid | password | role | email | phone
        for (let col = 4; col < row.length; col += 5) {
          const userid = row[col] ? String(row[col]).trim() : null;
          const password = row[col + 1] ? String(row[col + 1]).trim() : null;
          const role = row[col + 2] ? String(row[col + 2]).trim() : "";

          if (!userid || !password) continue;

          const username = userid.toLowerCase();

          // Match by username (case-insensitive)
          if (username === loggedInUsername.toLowerCase().trim()) {
            foundUser = {
              name: userid, // Keep original case
              role: role.toLowerCase().trim(),
              sheetId: row[0] ? String(row[0]).trim() : "",
              appScriptUrl: row[1] ? String(row[1]).trim() : "",
              folderId: row[2] ? String(row[2]).trim() : "",
            };
            break;
          }
        }
        
        if (foundUser) break;
      }
    }

    if (foundUser) {
      // Check if user has admin role - if not, deny access to this page
      if (foundUser.role !== "admin") {
        throw new Error("Access denied. This page is restricted to administrators only.");
      }

      setCurrentUser(foundUser.name);
      setUserRole(foundUser.role);
      console.log("Admin user found:", foundUser);
    } else {
      throw new Error(`User "${loggedInUsername}" not found in master sheet. Please contact administrator.`);
    }
    
  } catch (err) {
    console.error("Error fetching user:", err);
    setError(err.message);
  } finally {
    setUserLoading(false);
  }
}, []);


const fetchChecklistData = useCallback(async () => {
  if (!currentUser || userLoading) return;

  try {
    setLoading(true);

    // Use the user's specific sheet configuration from login data
    const userSheetId = sessionStorage.getItem("userSheetId");
    
    // ✅ ADD CACHE BUSTER - timestamp add karke har baar unique URL banao
    const cacheBuster = `&cacheBuster=${Date.now()}`;
    const checklistUrl = `https://docs.google.com/spreadsheets/d/${userSheetId}/gviz/tq?tqx=out:json&sheet=${CONFIG.CHECKLIST_SHEET}${cacheBuster}`;
    
    const response = await fetch(checklistUrl, {
      // ✅ ADD CACHE HEADERS
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      }
    });
    const text = await response.text();

    const jsonStart = text.indexOf("{");
    const jsonEnd = text.lastIndexOf("}") + 1;
    const jsonData = text.substring(jsonStart, jsonEnd);
    const data = JSON.parse(jsonData);

    if (data?.table?.rows) {
      const rows = data.table.rows.slice(1); // Skip header

      // Map columns according to your specification (C-J from Checklist sheet)
      const transformedData = rows
        .map((row, rowIndex) => {
          const baseData = {
            _id: `checklist_${rowIndex}_${Math.random()
              .toString(36)
              .substring(2, 15)}`,
            _rowIndex: rowIndex + 2,
            // Mapping columns C-J from Checklist sheet
            Department: row.c[2]?.v || "", // Column C - Department
            "Given By": row.c[3]?.v || "", // Column D - Given By
            Name: row.c[4]?.v || "", // Column E - Name
            "Task Description": row.c[5]?.v || "", // Column F - Task Description
            "Start Date": formatDate(row.c[6]?.v), // Column G - Start Date
            Frequency: row.c[7]?.v || "", // Column H - Frequency
            Reminders: row.c[8]?.v || "", // Column I - Reminders
            Attachment: row.c[9]?.v || "", // Column J - Attachment
            Task: "Checklist",
          };
          return baseData;
        })
        .filter((item) => {
          // Filter out rows where both Name and Task Description are empty
          return item.Name && item["Task Description"];
        });

      console.log(`Total checklist tasks before uniqueness filter:`, transformedData.length);

      // Create unique tasks based on Name + Task Description combination
      const uniqueTasksMap = new Map();
      transformedData.forEach((task) => {
        const key = `${task.Name?.toLowerCase().trim()}_${task[
          "Task Description"
        ]
          ?.toLowerCase()
          .trim()}`;
        if (!uniqueTasksMap.has(key)) {
          uniqueTasksMap.set(key, task);
        }
      });

      const uniqueTasks = Array.from(uniqueTasksMap.values());
      console.log(`Unique tasks after filtering:`, uniqueTasks.length);
      console.log("User role:", userRole, "Current user:", currentUser);

      // Apply role-based filtering
      let filteredData;
      if (userRole === "admin") {
        // Admin sees all unique tasks
        filteredData = uniqueTasks;
        console.log("Admin access: showing all unique checklist tasks");
      } else {
        // Regular user sees only their tasks (where Name matches current user)
        filteredData = uniqueTasks.filter((item) => {
          const itemName = (item.Name || "").toString().toLowerCase().trim();
          const currentUserLower = currentUser.toLowerCase().trim();

          return itemName === currentUserLower;
        });
        console.log(`User access: filtered checklist tasks for ${currentUser}:`, filteredData.length);
      }

      setTasks(filteredData);
    } else {
      throw new Error("Invalid checklist data format");
    }
  } catch (err) {
    console.error("Checklist fetch error:", err);
    setError(err.message || "Failed to load checklist data");
  } finally {
    setLoading(false);
  }
}, [currentUser, userRole, userLoading]);




// Generate unique task ID
const generateTaskId = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `TASK_${timestamp}_${random}`;
};

// Handle checkbox selection
const handleRowSelection = (taskId) => {
  const newSelected = new Set(selectedRows);
  const newEditing = new Set(editingRows);
  
  if (newSelected.has(taskId)) {
    newSelected.delete(taskId);
    newEditing.delete(taskId);
    // Remove from edited data
    const newEditedData = { ...editedData };
    delete newEditedData[taskId];
    setEditedData(newEditedData);
  } else {
    newSelected.add(taskId);
    newEditing.add(taskId);
    // Initialize edited data with current task data
    const task = filteredChecklistTasks.find(t => t._id === taskId);
    setEditedData(prev => ({
      ...prev,
      [taskId]: { ...task }
    }));
  }
  
  setSelectedRows(newSelected);
  setEditingRows(newEditing);
};

// Handle select all checkbox
const handleSelectAll = () => {
  if (selectedRows.size === filteredChecklistTasks.length) {
    // Deselect all
    setSelectedRows(new Set());
    setEditingRows(new Set());
    setEditedData({});
  } else {
    // Select all
    const allIds = new Set(filteredChecklistTasks.map(task => task._id));
    setSelectedRows(allIds);
    setEditingRows(allIds);
    
    // Initialize edited data for all tasks
    const newEditedData = {};
    filteredChecklistTasks.forEach(task => {
      newEditedData[task._id] = { ...task };
    });
    setEditedData(newEditedData);
  }
};

// Handle input change in edit mode
const handleInputChange = (taskId, field, value) => {
  setEditedData(prev => ({
    ...prev,
    [taskId]: {
      ...prev[taskId],
      [field]: value
    }
  }));
};

const submitSelectedTasks = async () => {
  try {
    setSubmitting(true);
    
    const userAppScriptUrl = sessionStorage.getItem("userAppScriptUrl");
    const userSheetId = sessionStorage.getItem("userSheetId");
    
    if (!userAppScriptUrl || !userSheetId) {
      throw new Error("User configuration missing. Please log in again.");
    }

    // Helper function to format date as DD/MM/YYYY
    const formatDateForSheet = (dateString) => {
      if (!dateString) return '';
      
      try {
        if (dateString.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          return dateString;
        }
        
        if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const parts = dateString.split('-');
          return `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
      } catch (e) {
        return dateString;
      }
    };

    // Get current timestamp
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const currentTimestamp = `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;

    // ✅ Name change detection code
    for (const taskId of selectedRows) {
      const editedTask = editedData[taskId];
      const originalTask = filteredChecklistTasks.find(t => t._id === taskId);
      
      // Check if Name field was changed
      if (editedTask && originalTask && editedTask.Name && originalTask.Name !== editedTask.Name) {
        const oldName = originalTask.Name;
        const newName = editedTask.Name;
        
        console.log(`Name changed from "${oldName}" to "${newName}"`);
        
        // Call Apps Script
        const updateChecklistUrl = `${userAppScriptUrl}?action=updateChecklistNames`;
        
        const response = await fetch(updateChecklistUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            oldName: oldName,
            newName: newName
          })
        });
        
        const result = await response.json();
        console.log("Update result:", result);
      }
    }

    // ✅ Fetch last Task ID with cache buster
    const cacheBuster = `&cacheBuster=${Date.now()}`;
    const sheetUrl = `https://docs.google.com/spreadsheets/d/${userSheetId}/gviz/tq?tqx=out:json&sheet=Unique${cacheBuster}`;
    const sheetResponse = await fetch(sheetUrl, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      }
    });
    const sheetText = await sheetResponse.text();
    
    const jsonStart = sheetText.indexOf("{");
    const jsonEnd = sheetText.lastIndexOf("}") + 1;
    const jsonData = sheetText.substring(jsonStart, jsonEnd);
    const sheetData = JSON.parse(jsonData);
    
    let lastTaskId = 0;
    if (sheetData?.table?.rows && sheetData.table.rows.length > 1) {
      for (let i = 1; i < sheetData.table.rows.length; i++) {
        const taskIdValue = sheetData.table.rows[i].c[1]?.v;
        if (taskIdValue) {
          const taskIdNum = parseInt(taskIdValue);
          if (!isNaN(taskIdNum) && taskIdNum > lastTaskId) {
            lastTaskId = taskIdNum;
          }
        }
      }
    }
    
    console.log("Last Task ID in sheet:", lastTaskId);
    
    // Generate tasks with sequential Task IDs
    const tasksToSubmit = Array.from(selectedRows).map((taskId, index) => {
      const editedTask = editedData[taskId];
      const newTaskId = lastTaskId + index + 1;
      
      return {
        timestamp: currentTimestamp,
        taskId: String(newTaskId),
        department: editedTask.Department || '',
        givenBy: editedTask['Given By'] || '',
        name: editedTask.Name || '',
        description: editedTask['Task Description'] || '',
        startDate: formatDateForSheet(editedTask['Start Date']),
        freq: editedTask.Frequency || '',
        enableReminders: editedTask.Reminders || '',
        requireAttachment: editedTask.Attachment || ''
      };
    });

    console.log("Submitting tasks with Task IDs starting from:", lastTaskId + 1);

    const submitUrl = `${userAppScriptUrl}?sheetName=Unique&action=insert&batchInsert=true`;
    
    const response = await fetch(submitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        rowData: JSON.stringify(tasksToSubmit),
        sheetName: 'Unique',
        action: 'insert',
        batchInsert: 'true'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log("Server response:", result);

    if (!result.success) {
      throw new Error(result.error || "Server returned error");
    }

    // ✅ CLEAR STATE FIRST
    setSelectedRows(new Set());
    setEditingRows(new Set());
    setEditedData({});
    
    // ✅ Show success message immediately
    alert(`✅ Successfully submitted ${tasksToSubmit.length} task(s)! Refreshing data...`);
    
    // ✅ ADD DELAY before fetching to ensure Google Sheets updates
    await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
    
    // ✅ FORCE REFRESH with cache buster
    await fetchChecklistData();
    
    console.log("Data refreshed successfully!");
    
  } catch (error) {
    console.error('Submission error:', error);
    alert(`❌ Error: ${error.message}`);
  } finally {
    setSubmitting(false);
  }
};








  const fetchDelegationData = useCallback(async () => {
    if (!currentUser || userLoading) return;

    try {
      setDelegationLoading(true);

      // Fetch from Delegation sheet
      const delegationUrl = `https://docs.google.com/spreadsheets/d/${CONFIG.SHEET_ID}/gviz/tq?tqx=out:json&sheet=${CONFIG.DELEGATION_SHEET}`;
      const response = await fetch(delegationUrl);
      const text = await response.text();

      const jsonStart = text.indexOf("{");
      const jsonEnd = text.lastIndexOf("}") + 1;
      const jsonData = text.substring(jsonStart, jsonEnd);
      const data = JSON.parse(jsonData);

      if (data?.table?.rows) {
        const rows = data.table.rows.slice(1); // Skip header
        const transformedData = rows.map((row, rowIndex) => {
          const baseData = {
            _id: `delegation_${rowIndex}_${Math.random()
              .toString(36)
              .substring(2, 15)}`,
            _rowIndex: rowIndex + 2,
            // Map columns from Delegation sheet (keep existing mapping)
            Timestamp: formatDate(row.c[0]?.v),
            "Task ID": row.c[1]?.v || "",
            Department: row.c[2]?.v || "",
            "Given By": row.c[3]?.v || "",
            Name: row.c[4]?.v || "",
            "Task Description": row.c[5]?.v || "",
            "Task Start Date": formatDate(row.c[6]?.v),
            Freq: row.c[7]?.v || "",
            "Enable Reminders": row.c[8]?.v || "",
            "Require Attachment": row.c[9]?.v || "",
          };
          return baseData;
        });

        // console.log(`Total delegation tasks:`, transformedData.length);

        // Apply role-based filtering (unchanged from original)
        let filteredData;
        if (userRole === "admin") {
          // Admin sees all tasks
          filteredData = transformedData;
          // console.log("Admin access: showing all delegation tasks");
        } else {
          // Regular user sees only their tasks
          filteredData = transformedData.filter((item) => {
            const itemName = (item.Name || "").toString().toLowerCase().trim();
            const itemGivenBy = (item["Given By"] || "")
              .toString()
              .toLowerCase()
              .trim();
            const currentUserLower = currentUser.toLowerCase().trim();

            const isAssignedToUser = itemName === currentUserLower;
            const isGivenByUser = itemGivenBy === currentUserLower;

            return isAssignedToUser || isGivenByUser;
          });
          // console.log(`User access: filtered delegation tasks for ${currentUser}:`, filteredData.length);
        }

        setDelegationTasks(filteredData);
      } else {
        throw new Error("Invalid delegation data format");
      }
    } catch (err) {
      console.error("Delegation fetch error:", err);
      setError(err.message || "Failed to load delegation data");
    } finally {
      setDelegationLoading(false);
    }
  }, [currentUser, userRole, userLoading]);

  const formatDate = (dateValue) => {
    if (!dateValue) return "";
    try {
      // Handle Google Sheets date format like "Date(2025,6,4)"
      if (typeof dateValue === "string" && dateValue.startsWith("Date(")) {
        const match = dateValue.match(/Date\((\d+),(\d+),(\d+)\)/);
        if (match) {
          const year = parseInt(match[1]);
          const month = parseInt(match[2]); // Note: Google Sheets month is 0-based like JS
          const day = parseInt(match[3]);
          const date = new Date(year, month, day);
          return format(date, "dd/MM/yyyy");
        }
      }

      // Handle regular date objects/strings
      const date = new Date(dateValue);
      if (!isNaN(date.getTime())) {
        return format(date, "dd/MM/yyyy");
      }

      return dateValue;
    } catch {
      return dateValue;
    }
  };

  const requestSort = (key) => {
    if (loading) return;
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const toggleDropdown = (dropdown) => {
    setDropdownOpen((prev) => ({
      ...prev,
      [dropdown]: !prev[dropdown],
    }));
  };

  const handleNameFilterSelect = (name) => {
    setNameFilter(name);
    setDropdownOpen({ ...dropdownOpen, name: false });
  };

  const handleFrequencyFilterSelect = (freq) => {
    setFreqFilter(freq);
    setDropdownOpen({ ...dropdownOpen, frequency: false });
  };

  const clearNameFilter = () => {
    setNameFilter("");
    setDropdownOpen({ ...dropdownOpen, name: false });
  };

  const clearFrequencyFilter = () => {
    setFreqFilter("");
    setDropdownOpen({ ...dropdownOpen, frequency: false });
  };

  // Get filter options based on active tab
  const getFilterOptions = () => {
    const currentTasks = activeTab === "checklist" ? tasks : delegationTasks;

    const names = [...new Set(currentTasks.map((task) => task.Name))].filter(
      (name) => name && typeof name === "string" && name.trim() !== ""
    );

    // For checklist, use 'Frequency' field, for delegation use 'Freq'
    const frequencies =
      activeTab === "checklist"
        ? [...new Set(currentTasks.map((task) => task.Frequency))].filter(
            (freq) => freq && typeof freq === "string" && freq.trim() !== ""
          )
        : [...new Set(currentTasks.map((task) => task.Freq))].filter(
            (freq) => freq && typeof freq === "string" && freq.trim() !== ""
          );

    return { names, frequencies };
  };

  const { names: currentNames, frequencies: currentFrequencies } =
    getFilterOptions();

  // Reset filters when changing tabs
  useEffect(() => {
    setNameFilter("");
    setFreqFilter("");
    setDropdownOpen({ name: false, frequency: false });
  }, [activeTab]);

  const filteredChecklistTasks = tasks
    .filter((task) => {
      const nameFilterPass = !nameFilter || task.Name === nameFilter;
      const freqFilterPass = !freqFilter || task.Frequency === freqFilter;
      const searchTermPass = Object.values(task).some(
        (value) =>
          value &&
          value.toString().toLowerCase().includes(searchTerm.toLowerCase())
      );
      return nameFilterPass && freqFilterPass && searchTermPass;
    })
    .sort((a, b) => {
      if (!sortConfig.key) return 0;
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === "asc" ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === "asc" ? 1 : -1;
      }
      return 0;
    });

  // Auto-detect user on component mount
  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  // Fetch task data when user is loaded
  useEffect(() => {
    if (currentUser && userRole && !userLoading) {
      // console.log("Fetching data for user:", currentUser, "with role:", userRole);
      fetchChecklistData();
      fetchDelegationData();
    }
  }, [
    fetchChecklistData,
    fetchDelegationData,
    currentUser,
    userRole,
    userLoading,
  ]);

  // Show loading while fetching user data
  if (userLoading) {
    return (
      // <AdminLayout>
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mb-4"></div>
          <p className="text-purple-600 text-lg">Loading user session...</p>
        </div>
      </div>
    );
  }

  // Show error if user not found or not logged in
  if (error) {
    return (
      // <AdminLayout>
      <div className="flex items-center justify-center min-h-screen">
        <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg border border-red-200">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <svg
                className="h-6 w-6 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 19c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Access Denied
            </h3>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => (window.location.href = "/login")}
              className="w-full bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="sticky top-0 z-30 bg-white pb-4 border-b border-gray-200">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-purple-700 pl-3">
              {CONFIG.PAGE_CONFIG.title}
            </h1>
            <p className="text-purple-600 text-sm pl-3">
              {currentUser && `Welcome ${currentUser}`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-5 w-full sm:w-auto">
            <div className="flex border border-purple-200 rounded-md overflow-hidden self-start">
              <button
                className={`px-4 py-2 text-sm font-medium ${
                  activeTab === "checklist"
                    ? "bg-purple-600 text-white"
                    : "bg-white text-purple-600 hover:bg-purple-50"
                }`}
                onClick={() => setActiveTab("checklist")}
              >
                Unique Task
              </button>
              {/* <button
                className={`px-4 py-2 text-sm font-medium ${
                  activeTab === "delegation"
                    ? "bg-purple-600 text-white"
                    : "bg-white text-purple-600 hover:bg-purple-50"
                }`}
                onClick={() => setActiveTab("delegation")}
              >
                Delegation
              </button> */}
            </div>

            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                disabled={loading || delegationLoading}
              />
            </div>

            <div className="flex gap-2">
              <div className="relative">
                <button
                  onClick={() => toggleDropdown("name")}
                  className="flex items-center gap-2 px-3 py-2 border border-purple-200 rounded-md bg-white text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Filter className="h-4 w-4" />
                  {nameFilter || "Filter by Name"}
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${
                      dropdownOpen.name ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {dropdownOpen.name && (
                  <div className="absolute z-50 mt-1 w-56 rounded-md bg-white shadow-lg border border-gray-200 max-h-60 overflow-auto">
                    <div className="py-1">
                      <button
                        onClick={clearNameFilter}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          !nameFilter
                            ? "bg-purple-100 text-purple-900"
                            : "text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        All Names
                      </button>
                      {currentNames.map((name) => (
                        <button
                          key={name}
                          onClick={() => handleNameFilterSelect(name)}
                          className={`block w-full text-left px-4 py-2 text-sm ${
                            nameFilter === name
                              ? "bg-purple-100 text-purple-900"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  onClick={() => toggleDropdown("frequency")}
                  className="flex items-center gap-2 px-3 py-2 border border-purple-200 rounded-md bg-white text-sm text-gray-700 hover:bg-gray-50"
                >
                  <Filter className="h-4 w-4" />
                  {freqFilter || "Filter by Frequency"}
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${
                      dropdownOpen.frequency ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {dropdownOpen.frequency && (
                  <div className="absolute z-50 mt-1 w-56 rounded-md bg-white shadow-lg border border-gray-200 max-h-60 overflow-auto">
                    <div className="py-1">
                      <button
                        onClick={clearFrequencyFilter}
                        className={`block w-full text-left px-4 py-2 text-sm ${
                          !freqFilter
                            ? "bg-purple-100 text-purple-900"
                            : "text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        All Frequencies
                      </button>
                      {currentFrequencies.map((freq) => (
                        <button
                          key={freq}
                          onClick={() => handleFrequencyFilterSelect(freq)}
                          className={`block w-full text-left px-4 py-2 text-sm ${
                            freqFilter === freq
                              ? "bg-purple-100 text-purple-900"
                              : "text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {currentUser && (
        <>
          {activeTab === "checklist" ? (
            <div className="mt-4 rounded-lg border border-purple-200 shadow-md bg-white overflow-hidden">
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100 p-4">
                <h2 className="text-purple-700 font-medium">
                  {userRole === "admin"
                    ? "All Unique Tasks"
                    : "My Unique Tasks"}
                </h2>
                <p className="text-purple-600 text-sm">
                  {userRole === "admin"
                    ? "Showing all unique tasks from checklist"
                    : CONFIG.PAGE_CONFIG.description}
                </p>
              </div>



              {/* Submit Button - Add this before the table div */}
{selectedRows.size > 0 && (
  <div className="mb-4 flex justify-end">
    <button
      onClick={submitSelectedTasks}
      disabled={submitting}
      className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md font-medium flex items-center gap-2"
    >
      {submitting ? (
        <>
          <div className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
          Submitting...
        </>
      ) : (
        `Submit ${selectedRows.size} Selected Task${selectedRows.size > 1 ? 's' : ''}`
      )}
    </button>
  </div>
)}


              <div
                className="hidden sm:block overflow-x-auto"
                style={{ maxHeight: "calc(100vh - 220px)" }}
              >
                <table className="min-w-full divide-y divide-gray-200">
                 <thead className="bg-gray-50 sticky top-0 z-20">
  <tr>
    {/* Action Column Header */}
    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
      <div className="flex items-center">
        <input
          type="checkbox"
          checked={selectedRows.size === filteredChecklistTasks.length && filteredChecklistTasks.length > 0}
          onChange={handleSelectAll}
          className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
        />
        <span className="ml-2">Action</span>
      </div>
    </th>
    
    {[
      { key: "Department", label: "Department" },
      { key: "Given By", label: "Given By" },
      { key: "Name", label: "Name" },
      {
        key: "Task Description",
        label: "Task Description",
        minWidth: "min-w-[300px]",
      },
      {
        key: "Start Date",
        label: "Start Date",
        bg: "bg-yellow-50",
      },
      { key: "Frequency", label: "Frequency" },
      { key: "Reminders", label: "Reminders" },
      { key: "Attachment", label: "Attachment" },
    ].map((column) => (
      <th
        key={column.label}
        className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
          column.bg || ""
        } ${column.minWidth || ""} ${
          column.key ? "cursor-pointer hover:bg-gray-100" : ""
        }`}
        onClick={() => column.key && requestSort(column.key)}
      >
        <div className="flex items-center">
          {column.label}
          {sortConfig.key === column.key && (
            <span className="ml-1">
              {sortConfig.direction === "asc" ? "↑" : "↓"}
            </span>
          )}
        </div>
      </th>
    ))}
  </tr>
</thead>


              <tbody className="bg-white divide-y divide-gray-200">
  {loading ? (
    <tr>
      <td colSpan={9} className="px-6 py-8 text-center">
        <div className="flex flex-col items-center justify-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500 mb-2"></div>
          <p className="text-purple-600">Loading Unique task...</p>
        </div>
      </td>
    </tr>
  ) : filteredChecklistTasks.length > 0 ? (
    filteredChecklistTasks.map((task) => {
      const isEditing = editingRows.has(task._id);
      const editedTask = editedData[task._id] || task;
      
      return (
        <tr key={task._id} className={`hover:bg-gray-50 ${isEditing ? 'bg-blue-50' : ''}`}>
          {/* Action Column */}
          <td className="px-6 py-4 whitespace-nowrap text-sm">
            <input
              type="checkbox"
              checked={selectedRows.has(task._id)}
              onChange={() => handleRowSelection(task._id)}
              className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
            />
          </td>
          
          {/* Department */}
          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
            {isEditing ? (
              <input
                type="text"
                value={editedTask.Department || ''}
                onChange={(e) => handleInputChange(task._id, 'Department', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task.Department || "—"
            )}
          </td>
          
          {/* Given By */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {isEditing ? (
              <input
                type="text"
                value={editedTask['Given By'] || ''}
                onChange={(e) => handleInputChange(task._id, 'Given By', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task["Given By"] || "—"
            )}
          </td>
          
          {/* Name */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {isEditing ? (
              <input
                type="text"
                value={editedTask.Name || ''}
                onChange={(e) => handleInputChange(task._id, 'Name', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task.Name || "—"
            )}
          </td>
          
          {/* Task Description */}
          <td className="px-6 py-4 text-sm text-gray-500 min-w-[300px] max-w-[400px]">
            {isEditing ? (
              <textarea
                value={editedTask['Task Description'] || ''}
                onChange={(e) => handleInputChange(task._id, 'Task Description', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                rows="2"
              />
            ) : (
              <div className="whitespace-normal break-words">
                {task["Task Description"] || "—"}
              </div>
            )}
          </td>
          
          {/* Start Date */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 bg-yellow-50">
            {isEditing ? (
              <input
                type="date"
                value={editedTask['Start Date'] || ''}
                onChange={(e) => handleInputChange(task._id, 'Start Date', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task["Start Date"] || "—"
            )}
          </td>
          
          {/* Frequency */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {isEditing ? (
              <select
                value={editedTask.Frequency || ''}
                onChange={(e) => handleInputChange(task._id, 'Frequency', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              >
                <option value="">Select Frequency</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            ) : (
              <span
                className={`px-2 py-1 rounded-full text-xs ${
                  task.Frequency === "Daily"
                    ? "bg-blue-100 text-blue-800"
                    : task.Frequency === "Weekly"
                    ? "bg-green-100 text-green-800"
                    : task.Frequency === "Monthly"
                    ? "bg-purple-100 text-purple-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {task.Frequency || "—"}
              </span>
            )}
          </td>
          
          {/* Reminders */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {isEditing ? (
              <input
                type="text"
                value={editedTask.Reminders || ''}
                onChange={(e) => handleInputChange(task._id, 'Reminders', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task.Reminders || "—"
            )}
          </td>
          
          {/* Attachment */}
          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {isEditing ? (
              <input
                type="text"
                value={editedTask.Attachment || ''}
                onChange={(e) => handleInputChange(task._id, 'Attachment', e.target.value)}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
              />
            ) : (
              task.Attachment || "—"
            )}
          </td>
        </tr>
      );
    })
  ) : (
    <tr>
      <td colSpan={9} className="px-6 py-4 text-center text-gray-500">
        {searchTerm || nameFilter || freqFilter
          ? "No tasks matching your filters"
          : userRole === "admin"
          ? "No unique tasks available"
          : "No unique tasks assigned to you"}
      </td>
    </tr>
  )}
</tbody>

                </table>
              </div>

              {/* Unique Tasks Table - Mobile Card View */}
             {/* Unique Tasks Table - Mobile Card View */}
<div
  className="sm:hidden space-y-4 p-4"
  style={{ maxHeight: "calc(100vh - 220px)", overflowY: "auto" }}
>
  {loading ? (
    <div className="text-center py-8">
      <div className="flex flex-col items-center justify-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500 mb-2"></div>
        <p className="text-purple-600">Loading Unique task...</p>
      </div>
    </div>
  ) : filteredChecklistTasks.length > 0 ? (
    <>
      {/* Select All Option - Mobile */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={selectedRows.size === filteredChecklistTasks.length && filteredChecklistTasks.length > 0}
            onChange={handleSelectAll}
            className="h-5 w-5 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
          />
          <span className="font-medium text-purple-700">
            Select All ({selectedRows.size}/{filteredChecklistTasks.length})
          </span>
        </label>
      </div>

      {filteredChecklistTasks.map((task) => {
        const isEditing = editingRows.has(task._id);
        const editedTask = editedData[task._id] || task;
        const isSelected = selectedRows.has(task._id);
        
        return (
          <div
            key={task._id}
            className={`bg-white border rounded-lg p-4 shadow-sm ${
              isSelected ? 'border-purple-500 bg-purple-50' : 'border-gray-200'
            }`}
          >
            {/* Checkbox at top of card */}
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => handleRowSelection(task._id)}
                  className="h-5 w-5 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                />
                <span className="font-medium text-gray-700">
                  {isSelected ? 'Selected' : 'Select Task'}
                </span>
              </label>
              {isSelected && (
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                  Editing Mode
                </span>
              )}
            </div>

            <div className="space-y-3">
              {/* Department */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Department:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedTask.Department || ''}
                    onChange={(e) => handleInputChange(task._id, 'Department', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task.Department || "—"}
                  </div>
                )}
              </div>

              {/* Given By */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Given By:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedTask['Given By'] || ''}
                    onChange={(e) => handleInputChange(task._id, 'Given By', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task["Given By"] || "—"}
                  </div>
                )}
              </div>

              {/* Name */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Name:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedTask.Name || ''}
                    onChange={(e) => handleInputChange(task._id, 'Name', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task.Name || "—"}
                  </div>
                )}
              </div>

              {/* Task Description */}
              <div className="flex justify-between items-start border-b pb-2">
                <span className="font-medium text-gray-700">Task Description:</span>
                {isEditing ? (
                  <textarea
                    value={editedTask['Task Description'] || ''}
                    onChange={(e) => handleInputChange(task._id, 'Task Description', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                    rows="2"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task["Task Description"] || "—"}
                  </div>
                )}
              </div>

              {/* Start Date */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Start Date:</span>
                {isEditing ? (
                  <input
                    type="date"
                    value={editedTask['Start Date'] || ''}
                    onChange={(e) => handleInputChange(task._id, 'Start Date', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words bg-yellow-50 px-2 py-1 rounded text-right">
                    {task["Start Date"] || "—"}
                  </div>
                )}
              </div>

              {/* Frequency */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Frequency:</span>
                {isEditing ? (
                  <select
                    value={editedTask.Frequency || ''}
                    onChange={(e) => handleInputChange(task._id, 'Frequency', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  >
                    <option value="">Select Frequency</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                ) : (
                  <span
                    className={`px-2 py-1 rounded-full text-xs ${
                      task.Frequency === "Daily"
                        ? "bg-blue-100 text-blue-800"
                        : task.Frequency === "Weekly"
                        ? "bg-green-100 text-green-800"
                        : task.Frequency === "Monthly"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {task.Frequency || "—"}
                  </span>
                )}
              </div>

              {/* Reminders */}
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-medium text-gray-700">Reminders:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedTask.Reminders || ''}
                    onChange={(e) => handleInputChange(task._id, 'Reminders', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task.Reminders || "—"}
                  </div>
                )}
              </div>

              {/* Attachment */}
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Attachment:</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editedTask.Attachment || ''}
                    onChange={(e) => handleInputChange(task._id, 'Attachment', e.target.value)}
                    className="w-3/5 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                ) : (
                  <div className="text-sm text-gray-900 break-words text-right w-3/5">
                    {task.Attachment || "—"}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  ) : (
    <div className="text-center text-gray-500 py-8">
      {searchTerm || nameFilter || freqFilter
        ? "No tasks matching your filters"
        : userRole === "admin"
        ? "No unique tasks available"
        : "No unique tasks assigned to you"}
    </div>
  )}
</div>
            </div>
          ) : (
            <DelegationPage
              searchTerm={searchTerm}
              nameFilter={nameFilter}
              freqFilter={freqFilter}
              setNameFilter={setNameFilter}
              setFreqFilter={setFreqFilter}
              currentUser={currentUser}
              userRole={userRole}
              CONFIG={CONFIG}
              delegationTasks={delegationTasks}
              delegationLoading={delegationLoading}
              loading={delegationLoading}
            />
          )}
        </>
      )}
    </>
  );
}
