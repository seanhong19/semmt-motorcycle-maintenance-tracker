import { createContext } from 'react';

/*
 * The context object lives in its own module so AuthContext.jsx can export
 * only the provider component — eslint-plugin-react-refresh requires that,
 * because mixing component and non-component exports breaks fast refresh.
 */
export const AuthContext = createContext(null);

export default AuthContext;
