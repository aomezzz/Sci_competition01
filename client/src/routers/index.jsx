import {createBrowserRouter} from "react-router-dom";
import MainLayout from "../layout/mainLayout";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import NotFound from "../pages/NotFound";

const router = createBrowserRouter([
    {
        path:"/",
        element:<MainLayout/>,
        children:[
            {   
                path:"/",
                element:<Home/>
            },
            {
                path:"login",
                element:<Login/>
            },
            {
                path:"register",
                element:<Register/>  
            },
            {
                path:"*",
                element:<NotFound/>
            }
        ]
    }
]);