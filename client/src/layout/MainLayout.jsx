import { outlet } from "react-router-dom";

const MainLayout = () => {
    return (
        <div className="flex flex-col min-h-screen">
            {/* Navbar */}
            <div className="fixed top-0 left-0 right-0 z-50">NavBar</div>
            {/* Main content */}
            <maiin className="flex-grow container mx-auto px-4 py-4 mt-16 mb-20 min-h-[calc(100vh-9rem)]">
                {outlet}
            </maiin>
            <div className="fixed bottom-0 left-0 right-0 z-50">Footer</div>
        </div>
    );
}

export default MainLayout;