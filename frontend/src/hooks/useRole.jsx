import React, { createContext, useContext } from 'react';
import { ROLES } from '../constants/roles';
import { useAuth } from './useAuth';

const RoleContext = createContext({
  role: ROLES.ADMIN,
  isRole: () => false,
});

export const RoleProvider = ({ children }) => {
  const auth = useAuth();
  const currentRole = auth?.user?.role || auth?.role || ROLES.ADMIN;

  const isRole = (targetRole) => {
    if (Array.isArray(targetRole)) {
      return targetRole.includes(currentRole);
    }
    return currentRole === targetRole;
  };

  return (
    <RoleContext.Provider value={{ role: currentRole, isRole }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);
