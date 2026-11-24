import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { companyService } from '../services/apiServices';

let cachedCompany = null;
let cachedCompanyId = null;

export function useActiveCompany() {
  const { user } = useSelector(s => s.caAuth || {});
  const localUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('caUser') || '{}');
    } catch {
      return {};
    }
  })();

  const companyId = user?.companyId || localUser?.companyId || parseInt(localStorage.getItem('companyId') || '1');
  
  // Persistent local cache for instantaneous rendering without layout jump
  const storedProfile = (() => {
    try {
      return JSON.parse(localStorage.getItem(`zyro_company_profile_${companyId}`) || '{}');
    } catch {
      return {};
    }
  })();

  const initialName = user?.companyName || localUser?.companyName || storedProfile?.companyName || localStorage.getItem('companyName') || (companyId === 1 ? 'Gabreil India' : 'Company');

  const [company, setCompany] = useState(() => {
    if (cachedCompany && cachedCompanyId === companyId) {
      return cachedCompany;
    }
    return {
      id: companyId,
      companyName: storedProfile.companyName || initialName,
      companyCode: storedProfile.companyCode || user?.companyCode || localUser?.companyCode || '',
      address: storedProfile.address || (companyId === 1 ? 'Sector 18, Udyog Vihar, Gurugram, Delhi-NCR - 122015' : ''),
      mobile: storedProfile.mobile || (companyId === 1 ? '7505363673' : ''),
      email: storedProfile.email || (companyId === 1 ? 'noreply@gabreilinida.com' : ''),
      gstin: storedProfile.gstin || (companyId === 1 ? '07AABCG1234F1Z5' : ''),
      logoUrl: storedProfile.logoUrl || '',
    };
  });

  useEffect(() => {
    let isMounted = true;
    if (companyId) {
      if (cachedCompany && cachedCompanyId === companyId) {
        setCompany(cachedCompany);
        return;
      }
      companyService.getById(companyId)
        .then(res => {
          if (!isMounted) return;
          const data = res.data?.data || {};
          const fullCompany = {
            id: companyId,
            companyName: data.companyName || initialName,
            companyCode: data.companyCode || user?.companyCode || '',
            address: data.address || '',
            mobile: data.mobile || '',
            email: data.email || '',
            gstin: data.gstin || '',
            logoUrl: data.logoUrl || '',
          };
          cachedCompany = fullCompany;
          cachedCompanyId = companyId;
          try {
            localStorage.setItem(`zyro_company_profile_${companyId}`, JSON.stringify(fullCompany));
          } catch (e) {
            console.warn(e);
          }
          setCompany(fullCompany);
        })
        .catch(err => {
          console.warn('Could not load company profile details:', err);
        });
    }
    return () => { isMounted = false; };
  }, [companyId, initialName]);

  return company;
}

export default useActiveCompany;
