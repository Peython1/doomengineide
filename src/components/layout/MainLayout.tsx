
import React from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import Header from './Header';
import AppSidebar from './AppSidebar';
import { ResizablePanelGroup } from '@/components/ui/resizable';

interface MainLayoutProps {
  children: React.ReactNode;
  header?: React.ReactNode; // Added header prop
}

const MainLayout = ({ children, header }: MainLayoutProps) => {
  return (
    <SidebarProvider>
      <div className="h-dvh flex flex-col w-full overflow-hidden">
        {header || <Header />}
        <div className="flex flex-1 overflow-hidden">
          <AppSidebar />
          <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default MainLayout;
