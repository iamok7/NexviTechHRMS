import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginPage from '../pages/Auth/LoginPage';
import SupervisorDashboard from '../components/dashboard/SupervisorDashboard';
import ManagerDashboard from '../components/dashboard/ManagerDashboard';
import AttendanceUpload from '../pages/Attendance/AttendanceUpload';
import FaceAttendanceSelect from '../pages/Attendance/FaceAttendanceSelect';
import FaceAttendanceCamera from '../pages/Attendance/FaceAttendanceCamera';
import UserProfile from '../pages/Auth/UserProfile';
import ChatList from '../pages/Chat/ChatList';
import ChatUserSelect from '../pages/Chat/ChatUserSelect';
import ChatDetail from '../pages/Chat/ChatDetail';
import TaskList from '../pages/Tasks/TaskList';
import CreateTask from '../pages/Tasks/CreateTask';
import TaskDetail from '../pages/Tasks/TaskDetail';
import RequestEmployee from '../pages/Onboarding/RequestEmployee';
import PostRequirement from '../pages/Recruitment/PostRequirement';

import AuthLoadingScreen from '../pages/Auth/AuthLoadingScreen';
import UserManagement from '../pages/Admin/UserManagement';
import MonitorAttendance from '../pages/Attendance/MonitorAttendance';
import DetailedAnalytics from '../pages/Analytics/DetailedAnalytics';


const Stack = createNativeStackNavigator();

export default function AppNavigator() {
    return (
        <NavigationContainer>
            <Stack.Navigator initialRouteName="AuthLoading">
                <Stack.Screen name="AuthLoading" component={AuthLoadingScreen} options={{ headerShown: false }} />
                <Stack.Screen name="Login" component={LoginPage} options={{ headerShown: false }} />
                <Stack.Screen name="Dashboard" component={SupervisorDashboard} options={{ title: 'Supervisor Overview', headerShown: false }} />
                <Stack.Screen name="ManagerDashboard" component={ManagerDashboard} options={{ title: 'Manager Console', headerShown: false }} />
                <Stack.Screen name="UserManagement" component={UserManagement} options={{ headerShown: false }} />
                <Stack.Screen name="MonitorAttendance" component={MonitorAttendance} options={{ headerShown: false }} />

                <Stack.Screen name="DetailedAnalytics" component={DetailedAnalytics} options={{ headerShown: false }} />
                <Stack.Screen name="UserProfile" component={UserProfile} options={{ headerShown: false }} />
                <Stack.Screen name="ChatList" component={ChatList} options={{ headerShown: false }} />
                <Stack.Screen name="ChatUserSelect" component={ChatUserSelect} options={{ headerShown: false }} />
                <Stack.Screen name="ChatDetail" component={ChatDetail} options={{ headerShown: false }} />
                <Stack.Screen name="TaskList" component={TaskList} options={{ headerShown: false }} />
                <Stack.Screen name="CreateTask" component={CreateTask} options={{ headerShown: false }} />
                <Stack.Screen name="TaskDetail" component={TaskDetail} options={{ headerShown: false }} />
                <Stack.Screen name="RequestEmployee" component={RequestEmployee} options={{ headerShown: false }} />
                <Stack.Screen name="PostRequirement" component={PostRequirement} options={{ headerShown: false }} />
                <Stack.Screen name="AttendanceUpload" component={AttendanceUpload} options={{ title: 'Attendance Upload' }} />
                <Stack.Screen name="FaceAttendanceSelect" component={FaceAttendanceSelect} options={{ headerShown: false }} />
                <Stack.Screen name="FaceAttendanceCamera" component={FaceAttendanceCamera} options={{ headerShown: false }} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
