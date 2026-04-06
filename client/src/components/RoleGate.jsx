import React from "react";
import { Navigate } from "react-router-dom";
import { getUser } from "../api.js";

export default function RoleGate({ role, children }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return children;
}
