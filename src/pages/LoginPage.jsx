"use client";

import { ClipboardList } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const LoginPage = () => {
  const navigate = useNavigate();
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [masterData, setMasterData] = useState({
    userCredentials: {},
    userRoles: {},
    userSheetConfigs: {}, // Add this line
  });

  const [loginLogo, setLoginLogo] = useState("");
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [toast, setToast] = useState({ show: false, message: "", type: "" });

  // Fetch master data on component mount
  // Replace the existing useEffect with fetchMasterData
  useEffect(() => {
    const fetchMasterData = async () => {
      const SHEET1_SCRIPT_URL =
        "https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec?sheet=master&action=fetch";

      try {
        setIsDataLoading(true);
        // console.log("Fetching Sheet1 data from Apps Script...");

        const response = await fetch(SHEET1_SCRIPT_URL);
        if (!response.ok)
          throw new Error(`HTTP error! status: ${response.status}`);

        const result = await response.json();
        // console.log("Sheet1 API Response:", result);

        if (!result.success)
          throw new Error(result.error || "Failed to fetch Sheet1 data");

        const data = result.data;

        const userCredentials = {};
        const userRoles = {};
        const userSheetConfigs = {};

        if (data && Array.isArray(data)) {
          // console.log("Raw Sheet1 data rows:", data.length);

          // Loop through rows (skip headers)
          for (let i = 1; i < data.length; i++) {
            const row = data[i];
            const sheetId = row[0] ? String(row[0]).trim() : "";
            const appScriptUrl = row[1] ? String(row[1]).trim() : "";
            const folderId = row[2] ? String(row[2]).trim() : "";

            if (!sheetId || !appScriptUrl) {
              // console.log(`Skipping row ${i}: missing Sheet ID or App Script URL`);
              continue;
            }

            

            // Loop through all user columns starting from index 3
            // Every user has 3 columns: userid | password | access
            for (let col = 4; col < row.length; col += 5) {
              const userid = row[col] ? String(row[col]).trim() : null;
              const password = row[col + 1]
                ? String(row[col + 1]).trim()
                : null;
              const role = row[col + 2] ? String(row[col + 2]).trim() : "";
              const email = row[col + 3] ? String(row[col + 3]).trim() : "";
              const phone = row[col + 4] ? String(row[col + 4]).trim() : "";
              let logo = row[3] ? String(row[3]).trim() : "";


              if (logo && !loginLogo) {
              // Convert Google Drive link to direct image URL
              const fileIdMatch = logo.match(/\/d\/([a-zA-Z0-9_-]+)/);
              const directImageUrl = fileIdMatch
                ? `https://drive.google.com/thumbnail?id=${fileIdMatch[1]}&sz=w200`
                : logo;
              // setLoginLogo(directImageUrl);
            }

              if (!userid || !password) continue;

              const username = userid.toLowerCase();

              const name = userid;

              if (!userCredentials[username]) {
                userCredentials[username] = password;
                userRoles[username] = role;
                userSheetConfigs[username] = {
                  sheetId,
                  appScriptUrl,
                  folderId,
                  name,
                  role,
                  email,
                  phone,
                  logo,
                };
                // console.log(`✓ Added user: ${username}, Role: ${role}, Access: ${access.join(", ")}`);
              }
            }
          }
        }

        // console.log("Final Users:", Object.keys(userCredentials).length);
        setMasterData({ userCredentials, userRoles, userSheetConfigs });

        if (Object.keys(userCredentials).length === 0) {
          showToast("No valid user data found in Sheet1.", "error");
        }
      } catch (error) {
        console.error("Error Fetching Sheet1 Data:", error);
        showToast(`Failed to load user data: ${error.message}`, "error");
      } finally {
        setIsDataLoading(false);
      }
    };

    fetchMasterData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // console.log("masterData",masterData);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoginLoading(true);

    try {
      const trimmedUsername = formData.username.trim().toLowerCase();
      const trimmedPassword = formData.password.trim();

      // console.log("masterData.userSheetConfigs",masterData.userSheetConfigs);

      // Check if the username exists in our credentials map
      if (trimmedUsername in masterData.userCredentials) {
        const correctPassword = masterData.userCredentials[trimmedUsername];
        const userRole = masterData.userRoles[trimmedUsername];
        const userConfig = masterData.userSheetConfigs[trimmedUsername];

        // Check if password matches
        if (correctPassword === trimmedPassword) {
          // Store user info in sessionStorage
          sessionStorage.setItem("username", trimmedUsername);
          sessionStorage.setItem("displayName", userConfig.name);

          // Store the user's specific sheet configuration
          sessionStorage.setItem("userSheetId", userConfig.sheetId);
          sessionStorage.setItem("userAppScriptUrl", userConfig.appScriptUrl);
          sessionStorage.setItem("userFolderId", userConfig.folderId);
          sessionStorage.setItem("role", JSON.stringify(userConfig.role));
          sessionStorage.setItem("phone", userConfig.phone);
          sessionStorage.setItem("email", JSON.stringify(userConfig.email));
          sessionStorage.setItem("userLogo", userConfig.logo);

          // Check if user is admin
          const isAdmin = userRole === "admin";
          // console.log(`User ${trimmedUsername} is admin: ${isAdmin}`);

          sessionStorage.setItem("role", isAdmin ? "admin" : "user");

          if (isAdmin) {
            sessionStorage.setItem("department", "all");
            sessionStorage.setItem("isAdmin", "true");
            // console.log("ADMIN LOGIN - Setting full access permissions");

            // Show success popup
            setShowSuccessPopup(true);

            // After 2 seconds, navigate to dashboard
            setTimeout(() => {
              navigate("/dashboard/admin");
            }, 2000);

            // navigate("/dashboard/admin");
          } else {
            sessionStorage.setItem("department", trimmedUsername);
            sessionStorage.setItem("isAdmin", "false");
            // console.log("USER LOGIN - Setting restricted access");

            // Show success popup
            setShowSuccessPopup(true);

            // After 2 seconds, navigate to dashboard
            setTimeout(() => {
              navigate("/dashboard/delegation");
            }, 2000);

            // navigate("/dashboard/delegation");
          }

          // Navigate to dashboard

          showToast(
            `Login successful. Welcome, ${userConfig.name}!`,
            "success"
          );
          return;
        } else {
          showToast(
            "Username or password is incorrect. Please try again.",
            "error"
          );
        }
      } else {
        showToast(
          "Username or password is incorrect. Please try again.",
          "error"
        );
      }

      console.error("Login Failed");
    } catch (error) {
      console.error("Login Error:", error);
      showToast(`Login failed: ${error.message}. Please try again.`, "error");
    } finally {
      setIsLoginLoading(false);
    }
  };

  const showToast = (message, type) => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "" });
    }, 5000); // Toast duration
  };

  useEffect(() => {
    setLoginLogo(loginLogo);
  }, [loginLogo]);

  // console.log("loginLogo", loginLogo);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="w-full max-w-md shadow-lg border border-blue-200 rounded-lg bg-white">
        <div className="space-y-1 p-4 bg-gradient-to-r from-blue-100 to-purple-100 rounded-t-lg">
          <div className="flex items-center justify-center mb-2">
            <ClipboardList className="h-10 w-10 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-blue-700">
              Checklist & Delegation
            </h2>
          </div>
          <p className="text-center text-blue-600">
            Login to access your tasks and delegations
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="username"
              className="flex items-center text-blue-700"
            >
              <i className="fas fa-user h-4 w-4 mr-2"></i>
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              placeholder="Enter your username"
              required
              value={formData.username}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="flex items-center text-blue-700"
            >
              <i className="fas fa-key h-4 w-4 mr-2"></i>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Enter your password"
              required
              value={formData.password}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 -mx-4 -mb-4 mt-4 rounded-b-lg">
            <button
              type="submit"
              className="w-full py-2 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-md font-medium disabled:opacity-50"
              disabled={isLoginLoading || isDataLoading}
            >
              {isLoginLoading
                ? "Logging in..."
                : isDataLoading
                ? "Loading..."
                : "Login"}
            </button>
          </div>
        </form>
        <div className="fixed left-0 right-0 bottom-0 py-1 px-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-center text-sm shadow-md z-10">
          <a
            href="https://www.botivate.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            Powered by-<span className="font-semibold">Botivate</span>
          </a>
        </div>
      </div>

      {/* Toast Notification */}
      {/* {toast.show && (
        <div
          className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg transition-all duration-300 ${
            toast.type === "success"
              ? "bg-green-100 text-green-800 border-l-4 border-green-500"
              : "bg-red-100 text-red-800 border-l-4 border-red-500"
          }`}
        >
          {toast.message}
        </div>
      )} */}

      {/* Success Popup Modal */}
      {showSuccessPopup && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl transform transition-all duration-300 scale-100 opacity-100">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
                <svg
                  className="h-6 w-6 text-green-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 className="mt-3 text-lg font-medium text-gray-900">
                Login Successful!
              </h3>
              <div className="mt-2 px-4 py-3">
                <p className="text-xl text-gray-600">
                  Welcome{" "}
                  <span className="font-semibold text-blue-600">
                    {formData.username.trim().toLowerCase()}
                  </span>
                  , you have successfully logged in.
                </p>
              </div>
              <div className="mt-4">
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Redirecting to {masterData.userRoles[formData.username.trim().toLowerCase()] === "admin" ? "Dashboard...": "Delegation..."}
                </p>
              </div>
            </div>
          </div> 
        </div>
      )}
    </div>
  );
};

export default LoginPage;
