import LeftSidebar from "../components/LeftSidebar";
import RightSidebar from "../components/RightSidebar";
import MobileBottomNav from "../components/MobileBottomNav";
export default function MainLayout({
  children
}) {
  return <div className="h-dvh w-full flex bg-study-background dark:bg-gray-900 text-gray-900 dark:text-white transition-colors duration-300 overflow-hidden">

      <a href="#learner-main" className="skip-link">Đến nội dung học tập</a>
      <LeftSidebar />


      <main id="learner-main" tabIndex={-1} className="flex-1 min-w-0 h-full overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6 scrollbar-thin">
        <div className="w-full max-w-[1060px] mx-auto">
          {children}
        </div>
      </main>


      <RightSidebar />


      <MobileBottomNav />
    </div>;
}
