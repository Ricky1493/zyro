import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

export default function CAPrivateRoute({ children }) {
  const { isAuthenticated, user } = useSelector((state) => state.caAuth);

  if (!isAuthenticated || !user) {
    return <Navigate to="/ca/login" replace />;
  }

  return children;
}
