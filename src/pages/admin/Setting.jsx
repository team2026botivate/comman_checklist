// import React, { useState } from "react";
// import AdminLayout from "../../components/layout/AdminLayout";
// import { Save, Loader } from "lucide-react";

// const Setting = () => {
//   const [formData, setFormData] = useState({
//     userid: "",
//     password: "",
//     role: "",
//     email: "",
//     phone: "",
//   });
//   const [loading, setLoading] = useState(false);
//   const [message, setMessage] = useState({ type: "", text: "" });

//   const handleInputChange = (e) => {
//     const { name, value } = e.target;
//     setFormData((prev) => ({
//       ...prev,
//       [name]: value,
//     }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     // Basic validation
//     if (
//       !formData.userid ||
//       !formData.password ||
//       !formData.role ||
//       !formData.email ||
//       !formData.phone
//     ) {
//       setMessage({ type: "error", text: "Please fill all fields" });
//       return;
//     }

//     // Email validation
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     if (!emailRegex.test(formData.email)) {
//       setMessage({ type: "error", text: "Please enter a valid email address" });
//       return;
//     }

//     // Phone validation (basic)
//     const phoneRegex = /^\d{10}$/;
//     if (!phoneRegex.test(formData.phone.replace(/\D/g, ""))) {
//       setMessage({
//         type: "error",
//         text: "Please enter a valid 10-digit phone number",
//       });
//       return;
//     }

//     setLoading(true);
//     setMessage({ type: "", text: "" });

//     try {
//       const userSheetId = sessionStorage.getItem("userSheetId");
//       // console.log("userSheetId:", userSheetId);

//       if (!userSheetId) {
//         throw new Error("Sheet ID not found in session storage");
//       }

//       // Prepare submission data
//       const submissionData = {
//         userid: formData.userid,
//         password: formData.password,
//         role: formData.role,
//         email: formData.email,
//         phone: formData.phone,
//         sheetId: userSheetId,
//       };

//       const url = `https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec?action=addUser&userData=${encodeURIComponent(
//         JSON.stringify(submissionData)
//       )}`;

//       const response = await fetch(url, {
//         method: "GET",
//         redirect: "follow",
//       });

//       const responseText = await response.text();
//       // console.log("Raw response:", responseText);

//       let result;
//       try {
//         result = JSON.parse(responseText);
//       } catch (parseError) {
//         console.error("JSON parse error:", parseError);
//         throw new Error(
//           "Invalid response from server: " + responseText.substring(0, 100)
//         );
//       }

//       if (result.success) {
//         setMessage({
//           type: "success",
//           text: `User added successfully in slot ${result.slot}!`,
//         });
//         // Reset form
//         setFormData({
//           userid: "",
//           password: "",
//           role: "",
//           email: "",
//           phone: "",
//         });
//       } else {
//         throw new Error(result.error || "Failed to add user");
//       }
//     } catch (error) {
//       console.error("Error submitting form:", error);
//       setMessage({
//         type: "error",
//         text: `Failed to add user: ${error.message}`,
//       });
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <AdminLayout>
//       <div className="max-w-2xl mx-auto p-6">
//         <div className="bg-white rounded-lg shadow-md border border-blue-100 overflow-hidden">
//           {/* Header */}
//           <div className="bg-gradient-to-r from-blue-50 to-pink-50 border-b border-blue-100 px-6 py-4">
//             <h1 className="text-2xl font-bold text-blue-700">
//               User Settings
//             </h1>
//             <p className="text-blue-600 text-sm mt-1">
//               Add new users to the system
//             </p>
//           </div>

//           {/* Message Alert */}
//           {message.text && (
//             <div
//               className={`mx-6 mt-4 p-3 rounded-md ${
//                 message.type === "success"
//                   ? "bg-green-50 border border-green-200 text-green-700"
//                   : "bg-red-50 border border-red-200 text-red-700"
//               }`}
//             >
//               {message.text}
//             </div>
//           )}

//           {/* Form */}
//           <form onSubmit={handleSubmit} className="p-6 space-y-6">
//             {/* User ID */}
//             <div>
//               <label
//                 htmlFor="userid"
//                 className="block text-sm font-medium text-gray-700 mb-2"
//               >
//                 User ID *
//               </label>
//               <input
//                 type="text"
//                 id="userid"
//                 name="userid"
//                 value={formData.userid}
//                 onChange={handleInputChange}
//                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                 placeholder="Enter user ID"
//                 required
//               />
//             </div>

//             {/* Password */}
//             <div>
//               <label
//                 htmlFor="password"
//                 className="block text-sm font-medium text-gray-700 mb-2"
//               >
//                 Password *
//               </label>
//               <input
//                 type="password"
//                 id="password"
//                 name="password"
//                 value={formData.password}
//                 onChange={handleInputChange}
//                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                 placeholder="Enter password"
//                 required
//               />
//             </div>

//             {/* Role */}
//             <div>
//               <label
//                 htmlFor="role"
//                 className="block text-sm font-medium text-gray-700 mb-2"
//               >
//                 Role *
//               </label>
//               <select
//                 id="role"
//                 name="role"
//                 value={formData.role}
//                 onChange={handleInputChange}
//                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                 required
//               >
//                 <option value="">Select Role</option>
//                 <option value="admin">Admin</option>
//                 <option value="user">User</option>
//                 <option value="manager">Manager</option>
//                 <option value="supervisor">Supervisor</option>
//               </select>
//             </div>

//             {/* Email */}
//             <div>
//               <label
//                 htmlFor="email"
//                 className="block text-sm font-medium text-gray-700 mb-2"
//               >
//                 Email *
//               </label>
//               <input
//                 type="email"
//                 id="email"
//                 name="email"
//                 value={formData.email}
//                 onChange={handleInputChange}
//                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                 placeholder="Enter email address"
//                 required
//               />
//             </div>

//             {/* Phone */}
//             <div>
//               <label
//                 htmlFor="phone"
//                 className="block text-sm font-medium text-gray-700 mb-2"
//               >
//                 Phone Number *
//               </label>
//               <input
//                 type="tel"
//                 id="phone"
//                 name="phone"
//                 value={formData.phone}
//                 onChange={handleInputChange}
//                 className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                 placeholder="Enter 10-digit phone number"
//                 required
//               />
//             </div>

//             {/* Submit Button */}
//             <div className="pt-4">
//               <button
//                 type="submit"
//                 disabled={loading}
//                 className={`w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
//                   loading
//                     ? "bg-gray-400 cursor-not-allowed"
//                     : "bg-blue-600 hover:bg-blue-700"
//                 }`}
//               >
//                 {loading ? (
//                   <>
//                     <Loader className="h-4 w-4 animate-spin" />
//                     Adding User...
//                   </>
//                 ) : (
//                   <>
//                     <Save className="h-4 w-4" />
//                     Add User
//                   </>
//                 )}
//               </button>
//             </div>
//           </form>
//         </div>
//       </div>
//     </AdminLayout>
//   );
// };

// export default Setting;






import React, { useState, useEffect } from "react";
import AdminLayout from "../../components/layout/AdminLayout";
import { Save, Loader, Plus, Trash2, Edit, X } from "lucide-react";

const Setting = () => {
  const [formData, setFormData] = useState({
    userid: "",
    password: "",
    role: "",
    email: "",
    phone: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [showModal, setShowModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);

  // Fetch users on component mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const userSheetId = sessionStorage.getItem("userSheetId");
      if (!userSheetId) {
        throw new Error("Sheet ID not found in session storage");
      }

      const url = `https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec?action=fetch&sheet=master`;
      
      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        const allData = result.data;
        const usersList = [];
        
        // Find the row with matching sheetId
        let targetRow = null;
        for (let i = 1; i < allData.length; i++) {
          if (allData[i][0] && allData[i][0].toString().trim() === userSheetId.toString().trim()) {
            targetRow = allData[i];
            break;
          }
        }

        if (targetRow) {
          // Extract users from slots (starting from column D, index 3)
          for (let col = 4; col < targetRow.length; col += 5) {
            const userid = targetRow[col];
            const password = targetRow[col + 1];
            const role = targetRow[col + 2];
            const email = targetRow[col + 3];
            const phone = targetRow[col + 4];

            // Only add if userid exists
            if (userid && userid.toString().trim() !== '') {
              const slotNumber = Math.floor((col - 4) / 5) + 1;
              usersList.push({
                slot: slotNumber,
                userid,
                password,
                role,
                email,
                phone,
              });
            }
          }
        }

        setUsers(usersList);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
      setMessage({
        type: "error",
        text: `Failed to fetch users: ${error.message}`,
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAddModal = () => {
    setEditingSlot(null);
    setFormData({
      userid: "",
      password: "",
      role: "",
      email: "",
      phone: "",
    });
    setShowModal(true);
    setMessage({ type: "", text: "" });
  };

  const openEditModal = (user) => {
    setEditingSlot(user.slot);
    setFormData({
      userid: user.userid,
      password: user.password,
      role: user.role,
      email: user.email,
      phone: user.phone,
    });
    setShowModal(true);
    setMessage({ type: "", text: "" });
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingSlot(null);
    setFormData({
      userid: "",
      password: "",
      role: "",
      email: "",
      phone: "",
    });
    setMessage({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation
    if (
      !formData.userid ||
      !formData.password ||
      !formData.role ||
      !formData.email ||
      !formData.phone
    ) {
      setMessage({ type: "error", text: "Please fill all fields" });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setMessage({ type: "error", text: "Please enter a valid email address" });
      return;
    }

    // Phone validation (basic)
    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(formData.phone.toString().replace(/\D/g, ""))) {
      setMessage({
        type: "error",
        text: "Please enter a valid 10-digit phone number",
      });
      return;
    }

    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const userSheetId = sessionStorage.getItem("userSheetId");

      if (!userSheetId) {
        throw new Error("Sheet ID not found in session storage");
      }

      // Prepare submission data
      const submissionData = {
        userid: formData.userid,
        password: formData.password,
        role: formData.role,
        email: formData.email,
        phone: formData.phone,
        sheetId: userSheetId,
        slot: editingSlot, // Include slot if editing
      };

      const url = `https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec?action=${editingSlot ? 'updateUser' : 'addUser'}&userData=${encodeURIComponent(
        JSON.stringify(submissionData)
      )}`;

      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
      });

      const responseText = await response.text();

      let result;
      try {
        result = JSON.parse(responseText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        throw new Error(
          "Invalid response from server: " + responseText.substring(0, 100)
        );
      }

      if (result.success) {
        setMessage({
          type: "success",
          text: editingSlot 
            ? `User updated successfully!` 
            : `User added successfully in slot ${result.slot}!`,
        });
        
        // Reset form and close modal
        setFormData({
          userid: "",
          password: "",
          role: "",
          email: "",
          phone: "",
        });
        
        // Refresh users list
        await fetchUsers();
        
        // Close modal after a short delay
        setTimeout(() => {
          closeModal();
        }, 1500);
      } else {
        throw new Error(result.error || `Failed to ${editingSlot ? 'update' : 'add'} user`);
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setMessage({
        type: "error",
        text: `Failed to ${editingSlot ? 'update' : 'add'} user: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (slot) => {
    if (!confirm(`Are you sure you want to delete user in slot ${slot}?`)) {
      return;
    }

    setLoadingUsers(true);
    try {
      const userSheetId = sessionStorage.getItem("userSheetId");
      if (!userSheetId) {
        throw new Error("Sheet ID not found in session storage");
      }

      const deleteData = {
        sheetId: userSheetId,
        slot: slot,
      };

      const url = `https://script.google.com/macros/s/AKfycbz3cyODIMH41RnTbZY4WVc-b7Ncg5gaddVP8rv9ShzNMf4ROPdATgEubIEXaOkIzVOg/exec?action=deleteUser&userData=${encodeURIComponent(
        JSON.stringify(deleteData)
      )}`;

      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
      });

      const result = await response.json();

      if (result.success) {
        setMessage({
          type: "success",
          text: `User deleted successfully!`,
        });
        await fetchUsers();
        setTimeout(() => {
          setMessage({ type: "", text: "" });
        }, 3000);
      } else {
        throw new Error(result.error || "Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      setMessage({
        type: "error",
        text: `Failed to delete user: ${error.message}`,
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  return (
    // <AdminLayout>
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header with Add Button */}
          <div className="bg-white rounded-lg shadow-md border border-blue-100 mb-6 p-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold text-blue-700">
                  User Management
                </h1>
                <p className="text-blue-600 text-sm mt-1">
                  Manage system users
                </p>
              </div>
              <button
                onClick={openAddModal}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-5 w-5" />
                Add User
              </button>
            </div>
          </div>

          {/* Message Alert */}
          {message.text && !showModal && (
            <div
              className={`mb-4 p-3 rounded-md ${
                message.type === "success"
                  ? "bg-green-50 border border-green-200 text-green-700"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white rounded-lg shadow-md border border-blue-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-blue-50 to-pink-50 border-b border-blue-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      Password
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      Phone
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-blue-700 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center">
                        <Loader className="h-6 w-6 animate-spin mx-auto text-blue-600" />
                        <p className="text-gray-500 mt-2">Loading users...</p>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                        No users found. Click "Add User" to create one.
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => (
                      <tr key={user.slot} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.userid}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.password}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-700">
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {user.phone}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditModal(user)}
                              className="text-blue-600 hover:text-blue-800 p-1 rounded hover:bg-blue-50"
                              title="Update"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(user.slot)}
                              className="text-red-600 hover:text-red-800 p-1 rounded hover:bg-red-50"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal */}
          {showModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-blue-50 to-pink-50 border-b border-blue-100 px-6 py-4 flex justify-between items-center sticky top-0">
                  <div>
                    <h2 className="text-2xl font-bold text-blue-700">
                      {editingSlot ? 'Update User' : 'Add New User'}
                    </h2>
                    <p className="text-blue-600 text-sm mt-1">
                      {editingSlot ? 'Update user information' : 'Add new user to the system'}
                    </p>
                  </div>
                  <button
                    onClick={closeModal}
                    className="text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-200"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {/* Message Alert in Modal */}
                {message.text && (
                  <div
                    className={`mx-6 mt-4 p-3 rounded-md ${
                      message.type === "success"
                        ? "bg-green-50 border border-green-200 text-green-700"
                        : "bg-red-50 border border-red-200 text-red-700"
                    }`}
                  >
                    {message.text}
                  </div>
                )}

                {/* Form */}
                <div className="p-6 space-y-6">
                  {/* User ID */}
                  <div>
                    <label
                      htmlFor="userid"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      User ID *
                    </label>
                    <input
                      type="text"
                      id="userid"
                      name="userid"
                      value={formData.userid}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter user ID"
                      required
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Password *
                    </label>
                    <input
                      type="text"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter password"
                      required
                    />
                  </div>

                  {/* Role */}
                  <div>
                    <label
                      htmlFor="role"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Role *
                    </label>
                    <select
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="">Select Role</option>
                      <option value="admin">Admin</option>
                      <option value="user">User</option>
                      <option value="manager">Manager</option>
                      <option value="supervisor">Supervisor</option>
                    </select>
                  </div>

                  {/* Email */}
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Email *
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter email address"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label
                      htmlFor="phone"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter 10-digit phone number"
                      required
                    />
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                        loading
                          ? "bg-gray-400 cursor-not-allowed"
                          : "bg-blue-600 hover:bg-blue-700"
                      }`}
                    >
                      {loading ? (
                        <>
                          <Loader className="h-4 w-4 animate-spin" />
                          {editingSlot ? 'Updating...' : 'Adding User...'}
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4" />
                          {editingSlot ? 'Update User' : 'Add User'}
                        </>
                      )}
                    </button>
                    <button
                      onClick={closeModal}
                      disabled={loading}
                      className="px-6 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
   
  );
};

export default Setting;