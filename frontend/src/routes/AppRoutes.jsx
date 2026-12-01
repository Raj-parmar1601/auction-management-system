import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';

// Common pages
import Home from '../pages/common/Home';
import Login from '../pages/common/Login';
import Register from '../pages/common/Register';
import Profile from '../pages/common/Profile';
import Notifications from '../pages/common/Notifications';

// Buyer pages
import BuyerDashboard from '../pages/buyer/BuyerDashboard';
import BrowseProducts from '../pages/buyer/BrowseProducts';
import BuyerProductDetails from '../pages/buyer/ProductDetails';
import Auctions from '../pages/buyer/Auctions';
import AuctionDetails from '../pages/buyer/AuctionDetails';
import MyBids from '../pages/buyer/MyBids';
import BuyerMyDisputes from '../pages/buyer/MyDisputes';

// Seller pages
import SellerDashboard from '../pages/seller/SellerDashboard';
import AddProduct from '../pages/seller/AddProduct';
import MyProducts from '../pages/seller/MyProducts';
import EditProduct from '../pages/seller/EditProduct';
import SellerProductDetails from '../pages/seller/ProductDetails';
import MyAuctions from '../pages/seller/MyAuctions';
import CreateAuction from '../pages/seller/CreateAuction';
import SellerMyDisputes from '../pages/seller/MyDisputes';

// Admin pages
import AdminDashboard from '../pages/admin/AdminDashboard';
import ManageProducts from '../pages/admin/ManageProducts';
import ProductReview from '../pages/admin/ProductReview';
import ManageDisputes from '../pages/admin/ManageDisputes';
import DisputeDetails from '../pages/admin/DisputeDetails';
import ManageBids from '../pages/admin/ManageBids';
import AdminAnalytics from '../pages/admin/AdminAnalytics';
import AuditLogs from '../pages/admin/AuditLogs';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/products" element={<BrowseProducts />} />
      <Route path="/products/:id" element={<BuyerProductDetails />} />
      <Route path="/auctions" element={<Auctions />} />
      <Route path="/auctions/:id" element={<AuctionDetails />} />

      {/* Authenticated User Routes */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        }
      />

      {/* Buyer Protected Routes */}
      <Route
        path="/buyer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['BUYER']}>
            <BuyerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/bids"
        element={
          <ProtectedRoute allowedRoles={['BUYER']}>
            <MyBids />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/auctions"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <MyAuctions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/auctions/create"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <CreateAuction />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/products"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <MyProducts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/products/add"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <AddProduct />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/products/:id"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <SellerProductDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/products/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <EditProduct />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buyer/disputes"
        element={
          <ProtectedRoute allowedRoles={['BUYER']}>
            <BuyerMyDisputes />
          </ProtectedRoute>
        }
      />

      {/* Seller Protected Routes */}
      <Route
        path="/seller/dashboard"
        element={
          <ProtectedRoute allowedRoles={['SELLER']}>
            <SellerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/products"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <MyProducts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/products/add"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <AddProduct />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/products/:id"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <SellerProductDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/products/:id/edit"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <EditProduct />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/auctions"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <MyAuctions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/auctions/create"
        element={
          <ProtectedRoute allowedRoles={['BUYER', 'SELLER']}>
            <CreateAuction />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/disputes"
        element={
          <ProtectedRoute allowedRoles={['SELLER']}>
            <SellerMyDisputes />
          </ProtectedRoute>
        }
      />

      {/* Admin Protected Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ManageProducts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/products/:id"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ProductReview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/disputes"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ManageDisputes />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/disputes/:id"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DisputeDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bids"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ManageBids />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminAnalytics />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AuditLogs />
          </ProtectedRoute>
        }
      />

      {/* Catch-all route */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
