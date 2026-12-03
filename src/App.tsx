/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminConsolePage } from './pages/AdminConsolePage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { CourseDetailsPage } from './pages/CourseDetailsPage';
import { CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { MyCoursesPage } from './pages/MyCoursesPage';
import { PaymentStatusPage } from './pages/PaymentStatusPage';
import { ProfilePage } from './pages/ProfilePage';
import { QrPaymentPage } from './pages/QrPaymentPage';
import { VideoPlayerPage } from './pages/VideoPlayerPage';

function AppRouter() {
  const { currentPath } = useAuth();
  const pathname = (currentPath.split('?')[0] || '/').replace(/\/+$/, '') || '/';

  if (pathname === '/') {
    return <HomePage />;
  }
  if (pathname === '/courses') {
    return <CoursesPage />;
  }
  if (pathname.startsWith('/courses/')) {
    const slug = decodeURIComponent(pathname.slice('/courses/'.length));
    return <CourseDetailsPage slug={slug} />;
  }
  if (pathname === '/login') {
    return <LoginPage />;
  }
  if (pathname === '/register') {
    return <RegisterPage />;
  }
  if (pathname.startsWith('/checkout/')) {
    const slug = decodeURIComponent(pathname.slice('/checkout/'.length));
    return <CheckoutPage slug={slug} />;
  }
  if (pathname.startsWith('/pay/')) {
    const slug = decodeURIComponent(pathname.slice('/pay/'.length));
    return <QrPaymentPage slug={slug} />;
  }
  if (pathname === '/payments') {
    return <PaymentStatusPage />;
  }
  if (pathname === '/my-courses') {
    return <MyCoursesPage />;
  }
  if (pathname.startsWith('/learn/')) {
    const parts = pathname.slice('/learn/'.length).split('/');
    const slug = decodeURIComponent(parts[0] || '');
    const lessonId = parts[1] ? Number(parts[1]) : undefined;
    return <VideoPlayerPage slug={slug} lessonIdParam={lessonId} />;
  }
  if (pathname === '/profile') {
    return <ProfilePage />;
  }
  if (pathname === '/admin/login') {
    return <AdminLoginPage />;
  }
  if (pathname === '/admin') {
    return <AdminConsolePage activeTab="dashboard" />;
  }
  if (pathname === '/admin/courses') {
    return <AdminConsolePage activeTab="courses" />;
  }
  if (pathname === '/admin/videos') {
    return <AdminConsolePage activeTab="videos" />;
  }
  if (pathname === '/admin/payments') {
    return <AdminConsolePage activeTab="payments" />;
  }
  if (pathname === '/admin/users') {
    return <AdminConsolePage activeTab="users" />;
  }
  if (pathname === '/admin/settings') {
    return <AdminConsolePage activeTab="settings" />;
  }

  return <HomePage />;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="flex min-h-screen flex-col bg-[#060913] text-[#F4F6FB]">
        <Navbar />
        <main className="flex-1">
          <AppRouter />
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
