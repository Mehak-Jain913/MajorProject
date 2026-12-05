import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useMaterials } from './useMaterials';
import { useToast } from './useToast';
import { useAuth } from './useAuth';
import { useNotifications } from './useNotifications';
import { apiClient } from '../services/api';

const ProcurementContext = createContext({
  suppliers: [],
  purchaseRequests: [],
  purchaseOrders: [],
  deliveries: [],
  grns: [],
  alerts: [],
  refreshProcurement: async () => {},
  addSupplier: async () => ({ success: false }),
  updateSupplier: async () => ({ success: false }),
  deleteSupplier: async () => ({ success: false }),
  createPurchaseRequest: async () => ({ success: false }),
  approvePurchaseRequest: async () => {},
  rejectPurchaseRequest: async () => {},
  createPurchaseOrder: async () => ({ success: false }),
  approvePurchaseOrder: async () => {},
  updateDeliveryStatus: async () => {},
  recordDelivery: async () => {},
  createGRN: async () => ({ success: false }),
  postGRN: async () => ({ success: false }),
  getSupplierById: () => null,
  getPurchaseRequestById: () => null,
  getPurchaseOrderById: () => null,
  getDeliveryById: () => null,
  getGRNById: () => null,
});

export const ProcurementProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { refreshMaterials } = useMaterials();
  const { refreshNotifications } = useNotifications();
  const { addToast } = useToast();

  const [suppliers, setSuppliers] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [grns, setGrns] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const resetState = useCallback(() => {
    setSuppliers([]);
    setPurchaseRequests([]);
    setPurchaseOrders([]);
    setDeliveries([]);
    setGrns([]);
    setAlerts([]);
  }, []);

  const refreshProcurement = useCallback(async () => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    try {
      const res = await apiClient.get('/procurement/bootstrap');
      if (res?.success && res.data) {
        const d = res.data;
        setSuppliers(Array.isArray(d.suppliers) ? d.suppliers : []);
        setPurchaseRequests(Array.isArray(d.purchaseRequests) ? d.purchaseRequests : []);
        setPurchaseOrders(Array.isArray(d.purchaseOrders) ? d.purchaseOrders : []);
        setDeliveries(Array.isArray(d.deliveries) ? d.deliveries : []);
        setGrns(Array.isArray(d.grns) ? d.grns : []);
        setAlerts(Array.isArray(d.alerts) ? d.alerts : []);
      }
    } catch (err) {
      console.warn('Unable to load procurement data from API:', err.message);
    }
  }, [isAuthenticated, resetState]);

  useEffect(() => {
    if (!isAuthenticated) {
      resetState();
      return;
    }
    refreshProcurement();
  }, [isAuthenticated, user?.id, refreshProcurement, resetState]);

  const getSupplierById = (id) =>
    suppliers.find((s) => s.id === id || s.supplierCode === id) || null;

  const getPurchaseRequestById = (id) =>
    purchaseRequests.find((pr) => pr.id === id || pr.prNumber === id) || null;

  const getPurchaseOrderById = (id) =>
    purchaseOrders.find((po) => po.id === id || po.poNumber === id) || null;

  const getDeliveryById = (id) =>
    deliveries.find((d) => d.id === id || d.deliveryNumber === id) || null;

  const getGRNById = (id) =>
    grns.find((g) => g.id === id || g.grnNumber === id) || null;

  const addSupplier = async (supplierData) => {
    try {
      const res = await apiClient.post('/procurement/suppliers', supplierData);
      if (res?.success && res.data?.supplier) {
        setSuppliers((prev) => [res.data.supplier, ...prev]);
        refreshNotifications();
        addToast({
          type: 'success',
          title: 'Supplier Registered',
          message: `Registered ${res.data.supplier.name}`,
        });
        return { success: true, supplier: res.data.supplier };
      }
      return { success: false, error: res?.error || 'Failed to register supplier.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to register supplier.' });
      return { success: false, error: err?.message || 'Failed to register supplier.' };
    }
  };

  const updateSupplier = async (id, updates) => {
    try {
      const res = await apiClient.put(`/procurement/suppliers/${encodeURIComponent(id)}`, updates);
      if (res?.success && res.data?.supplier) {
        setSuppliers((prev) =>
          prev.map((s) => (s.id === res.data.supplier.id ? res.data.supplier : s))
        );
        addToast({
          type: 'success',
          title: 'Supplier Updated',
          message: `${res.data.supplier.name} details updated.`,
        });
        return { success: true, supplier: res.data.supplier };
      }
      return { success: false, error: res?.error || 'Failed to update supplier.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to update supplier.' });
      return { success: false, error: err?.message || 'Failed to update supplier.' };
    }
  };

  const deleteSupplier = async (id) => {
    try {
      const res = await apiClient.delete(`/procurement/suppliers/${encodeURIComponent(id)}`);
      if (res?.success) {
        setSuppliers((prev) => prev.filter((s) => s.id !== id && s.supplierCode !== id));
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to delete supplier.' };
    } catch (err) {
      return { success: false, error: err?.message || 'Failed to delete supplier.' };
    }
  };

  const createPurchaseRequest = async (prData) => {
    try {
      const res = await apiClient.post('/procurement/purchase-requests', prData);
      if (res?.success && res.data?.purchaseRequest) {
        const pr = res.data.purchaseRequest;
        setPurchaseRequests((prev) => [pr, ...prev]);
        refreshNotifications();
        addToast({
          type: 'success',
          title: 'Purchase Request Submitted',
          message: `${pr.prNumber} created successfully.`,
        });
        return { success: true, purchaseRequest: pr };
      }
      return { success: false, error: res?.error || 'Failed to submit purchase request.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to submit purchase request.' });
      return { success: false, error: err?.message || 'Failed to submit purchase request.' };
    }
  };

  const approvePurchaseRequest = async (requestId) => {
    try {
      const res = await apiClient.patch(
        `/procurement/purchase-requests/${encodeURIComponent(requestId)}/status`,
        { status: 'Approved' }
      );
      if (res?.success && res.data?.purchaseRequest) {
        setPurchaseRequests((prev) =>
          prev.map((pr) =>
            pr.id === requestId || pr.prNumber === requestId ? res.data.purchaseRequest : pr
          )
        );
        addToast({ type: 'success', title: 'Request Approved', message: 'Purchase Request approved.' });
      }
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Approval failed.' });
    }
  };

  const rejectPurchaseRequest = async (requestId) => {
    try {
      const res = await apiClient.patch(
        `/procurement/purchase-requests/${encodeURIComponent(requestId)}/status`,
        { status: 'Rejected' }
      );
      if (res?.success && res.data?.purchaseRequest) {
        setPurchaseRequests((prev) =>
          prev.map((pr) =>
            pr.id === requestId || pr.prNumber === requestId ? res.data.purchaseRequest : pr
          )
        );
        addToast({ type: 'warning', title: 'Request Rejected', message: 'Purchase Request rejected.' });
      }
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Rejection failed.' });
    }
  };

  const createPurchaseOrder = async (poData) => {
    try {
      const res = await apiClient.post('/procurement/purchase-orders', poData);
      if (res?.success && res.data?.purchaseOrder) {
        const { purchaseOrder, delivery } = res.data;
        setPurchaseOrders((prev) => [purchaseOrder, ...prev]);
        if (delivery) setDeliveries((prev) => [delivery, ...prev]);
        if (poData.purchaseRequestId) {
          setPurchaseRequests((prev) =>
            prev.map((pr) =>
              pr.id === poData.purchaseRequestId || pr.prNumber === poData.purchaseRequestId
                ? { ...pr, status: 'Converted to PO' }
                : pr
            )
          );
        }
        refreshNotifications();
        addToast({
          type: 'success',
          title: 'Purchase Order Issued',
          message: `${purchaseOrder.poNumber} sent to ${purchaseOrder.supplierName}.`,
        });
        return { success: true, purchaseOrder };
      }
      return { success: false, error: res?.error || 'Failed to create purchase order.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to create purchase order.' });
      return { success: false, error: err?.message || 'Failed to create purchase order.' };
    }
  };

  const approvePurchaseOrder = async (poId) => {
    try {
      const res = await apiClient.patch(
        `/procurement/purchase-orders/${encodeURIComponent(poId)}/approve`,
        {}
      );
      if (res?.success && res.data?.purchaseOrder) {
        setPurchaseOrders((prev) =>
          prev.map((po) =>
            po.id === poId || po.poNumber === poId ? res.data.purchaseOrder : po
          )
        );
        addToast({ type: 'success', title: 'PO Approved', message: 'Purchase order approved.' });
      }
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Approval failed.' });
    }
  };

  const updateDeliveryStatus = async (deliveryId, statusData) => {
    try {
      const payload = typeof statusData === 'string' ? { status: statusData } : statusData;
      const res = await apiClient.patch(
        `/procurement/deliveries/${encodeURIComponent(deliveryId)}`,
        payload
      );
      if (res?.success && res.data?.delivery) {
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === deliveryId || d.deliveryNumber === deliveryId ? res.data.delivery : d
          )
        );
        refreshNotifications();
        addToast({
          type: 'info',
          title: 'Delivery Updated',
          message: `Delivery status updated to ${res.data.delivery.status}.`,
        });
      }
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Delivery update failed.' });
    }
  };

  const recordDelivery = (deliveryData) =>
    updateDeliveryStatus(deliveryData.id || deliveryData.deliveryId, deliveryData);

  const createGRN = async (grnData) => {
    try {
      const res = await apiClient.post('/procurement/grns', grnData);
      if (res?.success && res.data?.grn) {
        setGrns((prev) => [res.data.grn, ...prev]);
        addToast({
          type: 'success',
          title: 'GRN Created',
          message: `${res.data.grn.grnNumber} created as Draft.`,
        });
        return { success: true, grn: res.data.grn };
      }
      return { success: false, error: res?.error || 'Failed to create GRN.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to create GRN.' });
      return { success: false, error: err?.message || 'Failed to create GRN.' };
    }
  };

  const postGRN = async (grnId) => {
    try {
      const res = await apiClient.post(`/procurement/grns/${encodeURIComponent(grnId)}/post`, {});
      if (res?.success && res.data?.grn) {
        await Promise.all([refreshProcurement(), refreshMaterials(), refreshNotifications()]);
        addToast({
          type: 'success',
          title: 'GRN Posted to Inventory',
          message: `${res.data.grn.grnNumber} posted and stock inventory updated.`,
        });
        return { success: true };
      }
      return { success: false, error: res?.error || 'Failed to post GRN.' };
    } catch (err) {
      addToast({ type: 'danger', title: 'Error', message: err?.message || 'Failed to post GRN.' });
      return { success: false, error: err?.message || 'Failed to post GRN.' };
    }
  };

  return (
    <ProcurementContext.Provider
      value={{
        suppliers,
        purchaseRequests,
        purchaseOrders,
        deliveries,
        grns,
        alerts,
        refreshProcurement,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        createPurchaseRequest,
        approvePurchaseRequest,
        rejectPurchaseRequest,
        createPurchaseOrder,
        approvePurchaseOrder,
        updateDeliveryStatus,
        recordDelivery,
        createGRN,
        postGRN,
        getSupplierById,
        getPurchaseRequestById,
        getPurchaseOrderById,
        getDeliveryById,
        getGRNById,
      }}
    >
      {children}
    </ProcurementContext.Provider>
  );
};

export const useProcurement = () => useContext(ProcurementContext);
