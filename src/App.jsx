import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Calculator, 
  Package, 
  Clock, 
  TrendingUp, 
  AlertCircle,
  Settings2,
  Search,
  Loader2,
  ChevronDown,
  Ruler,
  Info,
  Pencil,
  X,
  Save,
  GripVertical,
  Link as LinkIcon,
  CheckSquare,
  Square,
  DollarSign,
  FileJson,
  Upload,
  List,
  FilePlus,
  Check,
  Menu,           // Icono Menú
  ChevronLeft,    // Icono Colapsar
  Home,           // Icono Inicio
  History,        // Icono Historial
  PieChart,       // Icono Reportes
  LogOut          // Icono Salir
} from 'lucide-react';

const App = () => {
  // --- ESTADOS DE LA APLICACIÓN Y LAYOUT ---
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState('calculator'); // 'calculator', 'history', 'settings'
  const [isMobile, setIsMobile] = useState(false);

  // Detectar móvil para comportamiento del sidebar
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false); // Cerrar sidebar por defecto en móvil
    };
    handleResize(); // Init
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => setSidebarOpen(!isSidebarOpen);


  // --- CONFIGURACIÓN DE URLs ---
  const CATALOG_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGl8PO7_NMyTVll94uMT8o-hv4usI59aan7Sx5p28h4JtItF_a_aeNw6EG4WmX2af9u7KPSYU9hVih/pub?output=csv';
  
  // URL de la hoja "Variables" 
  const VARIABLES_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGl8PO7_NMyTVll94uMT8o-hv4usI59aan7Sx5p28h4JtItF_a_aeNw6EG4WmX2af9u7KPSYU9hVih/pub?gid=1161676823&single=true&output=csv'; 

  // --- Constantes de Conversión ---
  const DIM_UNITS = [
    { label: 'in', value: 'in', factor: 1 },
    { label: 'cm', value: 'cm', factor: 0.393701 },
    { label: 'mm', value: 'mm', factor: 0.0393701 },
    { label: 'm', value: 'm', factor: 39.3701 },
    { label: 'ft', value: 'ft', factor: 12 },
  ];

  const getFactor = (unit) => DIM_UNITS.find(u => u.value === unit)?.factor || 1;

  // --- Refs para Drag & Drop y Archivos ---
  const dragItem = useRef(null);
  const dragOverItem = useRef(null);
  const fileInputRef = useRef(null);

  // --- Estados de Materiales ---
  const [materials, setMaterials] = useState([]);
  const [editingMaterialId, setEditingMaterialId] = useState(null);
  const [newMaterial, setNewMaterial] = useState({
    name: '',
    unit: 'Área (in²)', 
    quantity: '',
    width: '', 
    widthUnit: 'in',
    height: '', 
    heightUnit: 'in',
    cost: '',
    originalPrice: null,
    originalDims: null,
    applyMargin: true 
  });

  // --- Estados de Procesos ---
  const [processes, setProcesses] = useState([]);
  const [editingProcessId, setEditingProcessId] = useState(null);
  const [newProcess, setNewProcess] = useState({
    name: '',
    unit: 'Horas', 
    quantity: '', 
    qtyUnit: 'in',
    width: '', 
    widthUnit: 'in',
    height: '', 
    heightUnit: 'in',
    cost: '',
    originalPrice: null,
    applyMargin: true 
  });

  // --- Estados de Catálogos ---
  const [materialCatalog, setMaterialCatalog] = useState([]);
  const [processCatalog, setProcessCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingVariables, setLoadingVariables] = useState(false);
  
  // --- Estados de UI ---
  const [showMaterialDropdown, setShowMaterialDropdown] = useState(false);
  const [showProcessDropdown, setShowProcessDropdown] = useState(false);
  const materialDropdownRef = useRef(null);
  const processDropdownRef = useRef(null);

  // --- ESTADOS PARA MODALES ---
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogType, setCatalogType] = useState('material');
  const [catalogSearchTerm, setCatalogSearchTerm] = useState('');
  const [selectedCatalogItems, setSelectedCatalogItems] = useState([]);
  
  // Nuevo Estado: Modal de Confirmación Nueva Cotización
  const [showNewQuoteModal, setShowNewQuoteModal] = useState(false);
  
  // Nuevo Estado: Notificaciones Toast
  const [notification, setNotification] = useState(null);

  // --- Estado de Margen e Impuestos ---
  const [margin, setMargin] = useState(30);
  const [includeISV, setIncludeISV] = useState(false);
  const [isvRate, setIsvRate] = useState(15);

  // --- Definición de Unidades ---
  const MATERIAL_UNITS = ["Área (in²)", "Unidades"];
  const PROCESS_UNITS = ["Horas", "Área (in²)", "Lineal (in)", "Unidades"];

  // Helpers para lógica de UI
  const isDimensional = (unit) => unit === 'Área (in²)';
  const isLinear = (unit) => unit === 'Lineal (in)';

  // Helper Notificaciones
  const showNotification = (message, type = 'success') => {
      setNotification({ message, type });
      setTimeout(() => setNotification(null), 3000);
  };

  // --- Helper: Limpiador de URLs de Google Sheets ---
  const getCleanCsvUrl = (url) => {
    if (!url) return '';
    let cleanUrl = url.trim();
    if (cleanUrl.includes('/pubhtml')) {
      return cleanUrl.replace('/pubhtml', '/pub?output=csv');
    }
    if (cleanUrl.includes('/edit')) {
      return cleanUrl.replace(/\/edit.*$/, '/export?format=csv');
    }
    return cleanUrl;
  };

  // --- FUNCIONES JSON IMPORT/EXPORT Y RESET ---
  const exportJSON = () => {
    const data = {
      materials,
      processes,
      margin,
      includeISV,
      isvRate,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    const dateStr = new Date().toISOString().split('T')[0];
    link.download = `cotizacion-${dateStr}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(href);
  };

  const handleNewQuoteClick = () => {
    if (materials.length === 0 && processes.length === 0) {
        showNotification("La cotización ya está vacía.", "info");
        return;
    }
    setShowNewQuoteModal(true);
  };

  const confirmNewQuote = (shouldSave) => {
      if (shouldSave) {
          exportJSON();
          showNotification("Respaldo descargado y datos limpiados.");
      } else {
          showNotification("Datos limpiados (sin respaldo).", "info");
      }

      // Limpiar datos
      setMaterials([]);
      setProcesses([]);
      
      // Resetear inputs de entrada
      setNewMaterial({
          name: '', unit: 'Área (in²)', quantity: '', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, originalDims: null, applyMargin: true 
      });
      setNewProcess({
          name: '', unit: 'Horas', quantity: '', qtyUnit: 'in', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, applyMargin: true 
      });

      setShowNewQuoteModal(false);
  };

  const triggerImport = () => {
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
        fileInputRef.current.click();
    }
  };

  const handleImportJSON = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target.result;
        const parsedData = JSON.parse(content);
        
        if (Array.isArray(parsedData.materials)) setMaterials(parsedData.materials);
        if (Array.isArray(parsedData.processes)) setProcesses(parsedData.processes);
        
        if (parsedData.margin !== undefined && parsedData.margin !== null) setMargin(parsedData.margin);
        if (parsedData.includeISV !== undefined && parsedData.includeISV !== null) setIncludeISV(parsedData.includeISV);
        if (parsedData.isvRate !== undefined && parsedData.isvRate !== null) setIsvRate(parsedData.isvRate);
        
        showNotification("Respaldo cargado correctamente.");

      } catch (error) {
        console.error("Error importando JSON:", error);
        showNotification("Error al leer archivo JSON.", "error");
      }
    };
    reader.onerror = () => {
        showNotification("Error al intentar leer el archivo.", "error");
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // --- LÓGICA DEL MODAL DE CATÁLOGO ---
  const openCatalog = (type) => {
    setCatalogType(type);
    setCatalogSearchTerm('');
    setSelectedCatalogItems([]);
    setShowCatalogModal(true);
  };

  const toggleCatalogItem = (item) => {
    setSelectedCatalogItems(prev => {
      const exists = prev.find(i => i.name === item.name); // Usamos nombre como ID simple
      if (exists) {
        return prev.filter(i => i.name !== item.name);
      } else {
        return [...prev, item];
      }
    });
  };

  const confirmCatalogSelection = () => {
    const timestamp = Date.now();
    
    if (catalogType === 'material') {
      const newItems = selectedCatalogItems.map((item, index) => {
        let finalCost = item.cost;
        let originalDims = null;
        if (item.unit === 'Área (in²)') {
          if (item.sheetWidth > 0 && item.sheetHeight > 0) {
            const area = item.sheetWidth * item.sheetHeight;
            if (area > 0) finalCost = item.cost / area;
            originalDims = `${item.sheetWidth}" x ${item.sheetHeight}"`;
          } 
        }

        return {
          id: timestamp + index,
          name: item.name,
          unit: item.unit,
          cost: finalCost,
          originalPrice: finalCost,
          originalDims: originalDims,
          quantity: 1, // Default quantity
          width: '',
          height: '',
          widthUnit: 'in',
          heightUnit: 'in',
          calcWidth: 0,
          calcHeight: 0,
          inputWidth: '',
          inputHeight: '',
          applyMargin: true
        };
      });
      setMaterials([...materials, { ...newItems[0], id: timestamp + 0 }]); // Quick fix for single select simulation in loop
      // Better:
      setMaterials(prev => [...prev, ...newItems]);
    } else {
      // Processes
      const newItems = selectedCatalogItems.map((item, index) => {
        return {
            id: timestamp + index,
            name: item.name,
            unit: item.unit,
            cost: item.cost,
            originalPrice: item.cost,
            quantity: 1, // Default
            width: '',
            height: '',
            widthUnit: 'in',
            heightUnit: 'in',
            qtyUnit: 'in',
            calcWidth: 0,
            calcHeight: 0,
            calcQuantity: 1,
            inputWidth: '',
            inputHeight: '',
            inputQty: 1,
            applyMargin: true
        };
      });
      setProcesses(prev => [...prev, ...newItems]);
    }
    setShowCatalogModal(false);
    showNotification(`${selectedCatalogItems.length} ítems agregados.`);
  };

  // --- 1. Cargar Catálogo (Materiales/Procesos) ---
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const response = await fetch(CATALOG_URL);
        const text = await response.text();
        const rows = text.split('\n').map(row => row.split(','));
        
        const headers = rows[0].map(h => h.toLowerCase().trim());
        const typeIdx = headers.findIndex(h => h.includes('tipo') || h.includes('type') || h.includes('cat'));
        const nameIdx = headers.findIndex(h => h.includes('material') || h.includes('nombre') || h.includes('item'));
        const costIdx = headers.findIndex(h => h.includes('costo') || h.includes('precio') || h.includes('valor'));
        const unitIdx = headers.findIndex(h => h.includes('unidad') || h.includes('medida'));
        const presentationIdx = headers.findIndex(h => h.includes('presentaci') || h.includes('formato'));
        const widthIdx = headers.findIndex(h => h.includes('ancho') || h.includes('width'));
        const heightIdx = headers.findIndex(h => h.includes('alto') || h.includes('largo') || h.includes('height'));

        const materialsList = [];
        const processesList = [];

        rows.slice(1).forEach(row => {
          const name = nameIdx !== -1 ? row[nameIdx] : row[0];
          const rawType = typeIdx !== -1 ? row[typeIdx] : ''; 
          const type = rawType ? rawType.toLowerCase().trim() : 'material';
          
          const unitRaw = unitIdx !== -1 ? (row[unitIdx] || '').replace(/['"]+/g, '').trim().toLowerCase() : '';
          const presentationRaw = presentationIdx !== -1 ? (row[presentationIdx] || '').replace(/['"]+/g, '').trim().toLowerCase() : '';
          
          const cost = costIdx !== -1 ? row[costIdx] : (row[1] || row[3] || '0');
          const parsedCost = cost ? parseFloat(cost.replace(/[^0-9.]/g, '')) : 0;
          
          const sheetW = widthIdx !== -1 ? parseFloat(row[widthIdx]?.replace(/[^0-9.]/g, '')) : 0;
          const sheetH = heightIdx !== -1 ? parseFloat(row[heightIdx]?.replace(/[^0-9.]/g, '')) : 0;

          if (!name || name.trim() === '') return;

          let unit = 'Unidades'; 
          const check = (str, keywords) => keywords.some(k => str.includes(k));
          const combinedText = `${presentationRaw} ${unitRaw}`;

          if (check(combinedText, ['hora', 'hr', 'tiempo'])) {
             unit = 'Horas';
          } else if (check(combinedText, ['m2', 'area', 'cuadrado', 'hoja', 'lamina', 'lámina'])) {
             unit = 'Área (in²)';
          } else if (check(combinedText, ['lineal', 'metro', 'cm', 'in', 'largo', 'trayecto'])) {
             unit = 'Lineal (in)';
          } else if (check(combinedText, ['unidad', 'pieza', 'pza', 'kit', 'juego'])) {
             unit = 'Unidades';
          } else {
             if (type.includes('proceso')) {
                unit = 'Horas'; 
             } else {
                unit = 'Área (in²)';
             }
          }

          const item = {
            name: name.replace(/['"]+/g, '').trim(),
            unit: unit,
            cost: parsedCost,
            sheetWidth: sheetW || 0,
            sheetHeight: sheetH || 0,
            type: type
          };

          if (type.includes('proceso') || type.includes('mano de obra') || type.includes('servicio')) {
            processesList.push(item);
          } else {
            if (item.unit !== 'Unidades') item.unit = 'Área (in²)';
            materialsList.push(item);
          }
        });

        setMaterialCatalog(materialsList);
        setProcessCatalog(processesList);

      } catch (error) {
        console.error("Error cargando catálogo:", error);
      } finally {
        setLoadingCatalog(false);
      }
    };

    fetchCatalog();
  }, []);

  // --- 2. Cargar Variables ---
  useEffect(() => {
      const cleanUrl = getCleanCsvUrl(VARIABLES_SHEET_URL);
      if (!cleanUrl) return;

      const fetchVariables = async () => {
          setLoadingVariables(true);
          try {
              const response = await fetch(cleanUrl);
              const text = await response.text();
              
              if (text.trim().startsWith('<!DOCTYPE html>') || text.trim().startsWith('<html')) {
                  return;
              }

              const rows = text.split('\n').map(row => row.split(','));
              const headers = rows[0].map(h => h.toLowerCase().trim());
              const varIdx = headers.findIndex(h => h.includes('variable'));
              const valIdx = headers.findIndex(h => h.includes('valor'));

              if (varIdx !== -1 && valIdx !== -1) {
                  const marginRow = rows.find(row => {
                      const variableName = (row[varIdx] || '').toLowerCase();
                      return variableName.includes('margen') || variableName.includes('utilidad') || variableName.includes('margin');
                  });

                  if (marginRow) {
                      const rawVal = marginRow[valIdx];
                      const cleanVal = parseFloat(rawVal?.replace(/[^0-9.]/g, ''));
                      if (!isNaN(cleanVal)) {
                          setMargin(cleanVal);
                      }
                  }
              }
          } catch (error) {
              console.error("Error cargando variables:", error);
          } finally {
              setLoadingVariables(false);
          }
      };

      fetchVariables();
  }, []);

  // --- Listeners para cerrar menús ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (materialDropdownRef.current && !materialDropdownRef.current.contains(event.target)) {
        setShowMaterialDropdown(false);
      }
      if (processDropdownRef.current && !processDropdownRef.current.contains(event.target)) {
        setShowProcessDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // --- Filtros ---
  const filteredMaterials = useMemo(() => {
    if (!newMaterial.name) return [];
    const term = newMaterial.name.toLowerCase();
    return materialCatalog.filter(item => 
      item.name.toLowerCase().includes(term)
    ).slice(0, 8);
  }, [materialCatalog, newMaterial.name]);

  const filteredProcesses = useMemo(() => {
    if (!newProcess.name) return [];
    const term = newProcess.name.toLowerCase();
    return processCatalog.filter(item => 
      item.name.toLowerCase().includes(term)
    ).slice(0, 8);
  }, [processCatalog, newProcess.name]);

  // Filtros para el MODAL
  const filteredCatalogItems = useMemo(() => {
    const list = catalogType === 'material' ? materialCatalog : processCatalog;
    if (!catalogSearchTerm) return list;
    return list.filter(item => item.name.toLowerCase().includes(catalogSearchTerm.toLowerCase()));
  }, [catalogType, materialCatalog, processCatalog, catalogSearchTerm]);


  // --- Selección de Ítems (NORMALIZACIÓN DE COSTO) ---
  const selectMaterialItem = (item) => {
    let finalCost = item.cost;
    let originalDims = null;

    if (item.unit === 'Área (in²)') {
      if (item.sheetWidth > 0 && item.sheetHeight > 0) {
        const area = item.sheetWidth * item.sheetHeight;
        if (area > 0) finalCost = item.cost / area;
        originalDims = `${item.sheetWidth}" x ${item.sheetHeight}"`;
      } 
    }

    setNewMaterial({
      ...newMaterial,
      name: item.name,
      unit: item.unit,
      cost: finalCost, 
      originalPrice: finalCost,
      originalDims: originalDims,
      widthUnit: 'in', 
      heightUnit: 'in',
      applyMargin: true 
    });
    setShowMaterialDropdown(false);
  };

  const selectProcessItem = (item) => {
    setNewProcess({
      ...newProcess,
      name: item.name,
      unit: item.unit,
      cost: item.cost,
      originalPrice: item.cost,
      quantity: '',
      width: '',
      height: '',
      widthUnit: 'in',
      heightUnit: 'in',
      qtyUnit: 'in',
      applyMargin: true
    });
    setShowProcessDropdown(false);
  };

  // --- Drag & Drop ---
  const handleSortMaterials = () => {
    if (dragItem.current === null || dragOverItem.current === null) return;
    const _materials = [...materials];
    const draggedItemContent = _materials[dragItem.current];
    _materials.splice(dragItem.current, 1);
    _materials.splice(dragOverItem.current, 0, draggedItemContent);
    dragItem.current = null;
    dragOverItem.current = null;
    setMaterials(_materials);
  };

  const handleSortProcesses = () => {
    if (dragItem.current === null || dragOverItem.current === null) return;
    const _processes = [...processes];
    const draggedItemContent = _processes[dragItem.current];
    _processes.splice(dragItem.current, 1);
    _processes.splice(dragOverItem.current, 0, draggedItemContent);
    dragItem.current = null;
    dragOverItem.current = null;
    setProcesses(_processes);
  };

  // --- Acciones Materiales ---
  const handleEditMaterial = (material) => {
    setEditingMaterialId(material.id);
    setNewMaterial({
      name: material.name,
      unit: material.unit,
      quantity: material.quantity,
      cost: material.cost,
      width: material.inputWidth || '',
      widthUnit: material.inputWidthUnit || 'in',
      height: material.inputHeight || '',
      heightUnit: material.inputHeightUnit || 'in',
      originalPrice: material.originalPrice,
      originalDims: material.originalDims,
      applyMargin: material.applyMargin !== undefined ? material.applyMargin : true
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditMaterial = () => {
    setEditingMaterialId(null);
    setNewMaterial({ 
      name: '', unit: 'Área (in²)', quantity: '', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, originalDims: null, applyMargin: true
    });
  };

  const addOrUpdateMaterial = () => {
    if (!newMaterial.name || !newMaterial.quantity || !newMaterial.cost) return;
    if (newMaterial.unit === 'Área (in²)' && (!newMaterial.width || !newMaterial.height)) return;

    const finalWidth = parseFloat(newMaterial.width) * getFactor(newMaterial.widthUnit);
    const finalHeight = parseFloat(newMaterial.height) * getFactor(newMaterial.heightUnit);

    const materialData = {
      ...newMaterial,
      calcWidth: finalWidth,
      calcHeight: finalHeight,
      inputWidth: newMaterial.width,
      inputWidthUnit: newMaterial.widthUnit,
      inputHeight: newMaterial.height,
      inputHeightUnit: newMaterial.heightUnit
    };

    if (editingMaterialId) {
      setMaterials(materials.map(m => m.id === editingMaterialId ? { ...materialData, id: m.id } : m));
      setEditingMaterialId(null);
    } else {
      setMaterials([...materials, { ...materialData, id: Date.now() }]);
    }
    
    setNewMaterial({ 
      name: '', unit: 'Área (in²)', quantity: '', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, originalDims: null, applyMargin: true
    });
    setShowMaterialDropdown(false);
  };

  const removeMaterial = (id) => {
    if (editingMaterialId === id) cancelEditMaterial();
    setMaterials(materials.filter(m => m.id !== id));
  };

  // --- Acciones Procesos ---
  const handleEditProcess = (process) => {
    setEditingProcessId(process.id);
    setNewProcess({
      name: process.name,
      unit: process.unit,
      quantity: process.inputQty || process.quantity, 
      cost: process.cost,
      width: process.inputWidth || '',
      widthUnit: process.inputWidthUnit || 'in',
      height: process.inputHeight || '',
      heightUnit: process.inputHeightUnit || 'in',
      qtyUnit: process.inputQtyUnit || 'in',
      originalPrice: process.originalPrice,
      applyMargin: process.applyMargin !== undefined ? process.applyMargin : true
    });
  };

  const cancelEditProcess = () => {
    setEditingProcessId(null);
    setNewProcess({
        name: '', unit: 'Horas', quantity: '', qtyUnit: 'in', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, applyMargin: true
    });
  };

  const addOrUpdateProcess = () => {
    if (!newProcess.name || !newProcess.cost) return;
    
    if (newProcess.unit === 'Área (in²)' && (!newProcess.width || !newProcess.height)) return;
    if (newProcess.unit !== 'Área (in²)' && !newProcess.quantity) return;

    const finalWidth = parseFloat(newProcess.width) * getFactor(newProcess.widthUnit);
    const finalHeight = parseFloat(newProcess.height) * getFactor(newProcess.heightUnit);
    
    let finalQty = parseFloat(newProcess.quantity);
    if (newProcess.unit === 'Lineal (in)') {
      finalQty = finalQty * getFactor(newProcess.qtyUnit);
    }

    const processData = {
      ...newProcess,
      calcWidth: finalWidth,
      calcHeight: finalHeight,
      calcQuantity: finalQty,
      inputWidth: newProcess.width,
      inputWidthUnit: newProcess.widthUnit,
      inputHeight: newProcess.height,
      inputHeightUnit: newProcess.heightUnit,
      inputQty: newProcess.quantity,
      inputQtyUnit: newProcess.qtyUnit
    };

    if (editingProcessId) {
        setProcesses(processes.map(p => p.id === editingProcessId ? { ...processData, id: p.id } : p));
        setEditingProcessId(null);
    } else {
        setProcesses([...processes, { ...processData, id: Date.now() }]);
    }
    
    setNewProcess({
        name: '', unit: 'Horas', quantity: '', qtyUnit: 'in', width: '', widthUnit: 'in', height: '', heightUnit: 'in', cost: '', originalPrice: null, applyMargin: true
    });
    setShowProcessDropdown(false);
  };

  const removeProcess = (id) => {
    if (editingProcessId === id) cancelEditProcess();
    setProcesses(processes.filter(p => p.id !== id));
  };

  // --- CÁLCULOS CENTRALIZADOS ---
  const totals = useMemo(() => {
    let totalBaseCost = 0; // Costo de Producción (Costo real de los insumos)
    let costSubjectToMargin = 0; // Costos a los que aplicaremos el margen %
    let fixedSalesPrice = 0;     // Precio de venta directo (donde el usuario quitó el margen auto)
    let fixedSalesCost = 0;      // Costo asociado a ese precio directo (para saber la ganancia oculta)

    const calculateItemTotals = (items) => {
        let sectionTotal = 0;
        
        items.forEach(item => {
            const qty = parseFloat(item.quantity) || 0;
            const inputCost = parseFloat(item.cost) || 0;
            const baseCostUnit = item.originalPrice !== null ? item.originalPrice : inputCost;

            // Multiplicador de cantidad (area, lineal o unidad)
            let mult = 1;
            if (item.unit === 'Área (in²)') {
                mult = (item.calcWidth || 0) * (item.calcHeight || 0) * qty;
            } else if (item.unit === 'Lineal (in)') {
                mult = (item.calcQuantity || 0);
            } else {
                mult = item.unit === 'Horas' ? (item.calcQuantity || qty) : qty;
            }

            const itemTotalInput = inputCost * mult;
            const itemTotalBase = baseCostUnit * mult;

            if (item.applyMargin) {
                totalBaseCost += itemTotalInput;
                costSubjectToMargin += itemTotalInput;
                sectionTotal += itemTotalInput; 
            } else {
                const realCost = item.originalPrice !== null ? itemTotalBase : itemTotalInput;
                totalBaseCost += realCost; 
                fixedSalesCost += realCost;
                fixedSalesPrice += itemTotalInput;
                sectionTotal += realCost;
            }
        });
        return sectionTotal;
    };

    const matTotalCost = calculateItemTotals(materials); 
    const procTotalCost = calculateItemTotals(processes);

    const productionCostTotal = matTotalCost + procTotalCost;

    const marginFactor = parseFloat(margin) / 100;
    let calculatedSalesPrice = 0;
    let calculatedProfit = 0;

    if (costSubjectToMargin > 0) {
        if (marginFactor < 1) {
            calculatedSalesPrice = costSubjectToMargin / (1 - marginFactor);
        } else {
            calculatedSalesPrice = costSubjectToMargin * (1 + marginFactor);
        }
        calculatedProfit = calculatedSalesPrice - costSubjectToMargin;
    }

    const fixedProfit = fixedSalesPrice - fixedSalesCost;
    const totalSalesPrice = calculatedSalesPrice + fixedSalesPrice;
    const totalProfit = calculatedProfit + fixedProfit;
    const isvAmount = includeISV ? totalSalesPrice * (parseFloat(isvRate) / 100) : 0;
    const finalPrice = totalSalesPrice + isvAmount;

    return { 
      matTotal: matTotalCost, 
      procTotal: procTotalCost, 
      productionCost: productionCostTotal, 
      profit: totalProfit, 
      salesPrice: totalSalesPrice, 
      isvAmount, 
      finalPrice 
    };
  }, [materials, processes, margin, includeISV, isvRate]);

  // --- Formatters ---
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('es-HN', {
      style: 'currency',
      currency: 'HNL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  };

  const formatSmallCurrency = (val) => {
     if (val > 0 && val < 1) return `L. ${parseFloat(val).toFixed(4)}`;
     return formatCurrency(val);
  };

  const getLabel = (unit, type) => {
      if (type === 'cost') {
        if (unit === 'Área (in²)') return 'L./in²';
        if (unit === 'Lineal (in)') return 'L./in';
        if (unit === 'Horas') return 'L./hr';
        return 'L./u';
      }
      if (type === 'qty') {
          if (unit === 'Horas') return 'Horas';
          if (unit === 'Lineal (in)') return 'Largo';
          return 'Cant.';
      }
      return '';
  };

  const UnitSelect = ({ value, onChange }) => (
    <div className="absolute right-0 top-0 h-full border-l border-slate-200 bg-slate-50 rounded-r-lg overflow-hidden">
        <select 
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-full bg-transparent text-[10px] font-bold text-slate-600 px-1.5 focus:outline-none cursor-pointer hover:bg-slate-100 appearance-none text-center min-w-[35px]"
        >
            {DIM_UNITS.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
        </select>
    </div>
  );

  // --- MENU COMPONENT ---
  const Sidebar = () => (
      <aside 
          className={`
            fixed top-0 left-0 h-full bg-white border-r border-slate-200 z-[60] transition-all duration-300 ease-in-out shadow-xl lg:shadow-none
            ${isSidebarOpen ? 'w-64 translate-x-0' : (isMobile ? '-translate-x-full' : 'w-20 translate-x-0')}
            ${isMobile ? 'lg:hidden' : ''}
          `}
      >
        <div className="h-full flex flex-col">
            {/* Header del Sidebar */}
            <div className={`flex items-center h-16 border-b border-slate-100 px-4 ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
                {isSidebarOpen ? (
                    <div className="flex items-center gap-2 font-bold text-slate-800 text-lg">
                        <Calculator className="text-blue-600" />
                        <span>Calculadora</span>
                    </div>
                ) : (
                    <Calculator className="text-blue-600 w-8 h-8" />
                )}
                {!isMobile && isSidebarOpen && (
                    <button onClick={toggleSidebar} className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100">
                        <ChevronLeft size={20} />
                    </button>
                )}
            </div>

            {/* Menu Items */}
            <nav className="flex-1 py-6 px-3 space-y-2">
                <button 
                    onClick={() => { setActiveView('calculator'); if(isMobile) setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'calculator' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                >
                    <Home size={22} className={activeView === 'calculator' ? 'text-blue-600' : 'text-slate-400'} />
                    {isSidebarOpen && <span>Calculadora</span>}
                    {!isSidebarOpen && activeView === 'calculator' && <div className="absolute left-16 bg-blue-800 text-white text-xs px-2 py-1 rounded shadow-md z-50">Calculadora</div>}
                </button>

                <button 
                    onClick={() => { setActiveView('history'); if(isMobile) setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'history' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                >
                    <History size={22} className={activeView === 'history' ? 'text-blue-600' : 'text-slate-400'} />
                    {isSidebarOpen && <span>Historial</span>}
                </button>

                 <button 
                    onClick={() => { setActiveView('reports'); if(isMobile) setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'reports' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                >
                    <PieChart size={22} className={activeView === 'reports' ? 'text-blue-600' : 'text-slate-400'} />
                    {isSidebarOpen && <span>Reportes</span>}
                </button>

                <div className="my-4 border-t border-slate-100"></div>

                <button 
                    onClick={() => { setActiveView('settings'); if(isMobile) setSidebarOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all ${activeView === 'settings' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                >
                    <Settings2 size={22} className={activeView === 'settings' ? 'text-blue-600' : 'text-slate-400'} />
                    {isSidebarOpen && <span>Configuración</span>}
                </button>
            </nav>

            {/* Footer Sidebar */}
            <div className="p-4 border-t border-slate-100">
                <button className="w-full flex items-center gap-3 px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <LogOut size={20} />
                    {isSidebarOpen && <span className="text-sm font-medium">Cerrar Sesión</span>}
                </button>
            </div>
        </div>
      </aside>
  );

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900 relative">
      {/* Toast Notification Container */}
      {notification && (
        <div className={`fixed top-4 right-4 z-[200] px-4 py-3 rounded-xl shadow-lg border flex items-center gap-3 animate-in fade-in slide-in-from-top-5 duration-300 ${
            notification.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 
            notification.type === 'info' ? 'bg-blue-50 border-blue-200 text-blue-800' :
            'bg-green-50 border-green-200 text-green-800'
        }`}>
            {notification.type === 'error' ? <AlertCircle size={20} /> : <Check size={20} />}
            <span className="text-sm font-semibold">{notification.message}</span>
        </div>
      )}

      {/* OVERLAY MOBILE */}
      {isMobile && isSidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-[55]" onClick={() => setSidebarOpen(false)}></div>
      )}

      {/* SIDEBAR */}
      <Sidebar />

      {/* MAIN CONTENT AREA */}
      <main className={`flex-1 flex flex-col h-full overflow-hidden transition-all duration-300 ${!isMobile && (isSidebarOpen ? 'ml-64' : 'ml-20')}`}>
        
        {/* VIEW CONTAINER CON SCROLL */}
        <div className="flex-1 overflow-y-auto bg-slate-50">
            {activeView === 'calculator' && (
                <div className="p-4 md:p-8 max-w-6xl mx-auto min-h-full">
                    
                    {/* Header Principal con Botón Menú */}
                    <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={toggleSidebar} 
                                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-600 shadow-sm"
                            >
                                <Menu size={20} />
                            </button>
                            <div>
                                <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
                                    <Calculator className="text-blue-600 md:hidden" size={24} />
                                    Calculadora
                                </h1>
                                <p className="text-slate-500 text-sm">Gestión de producción por dimensiones</p>
                            </div>
                        </div>

                        {/* Control de Margen Rápido */}
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4 self-start md:self-auto">
                            <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                                <TrendingUp className="text-green-600" size={18} />
                                <span className="text-sm font-bold">Margen:</span>
                                {loadingVariables && <Loader2 size={12} className="animate-spin text-blue-500" />}
                                {!loadingVariables && !VARIABLES_SHEET_URL && <LinkIcon size={12} className="text-amber-500" title="Configura la hoja de variables" />}
                            </div>
                            <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                                {VARIABLES_SHEET_URL ? "Desde Hoja" : "Manual"}
                            </span>
                            </div>
                            <div className="flex items-center bg-slate-100 rounded-lg px-3 py-1">
                            <input 
                                type="number"
                                value={margin}
                                max="99"
                                onChange={(e) => setMargin(e.target.value)}
                                className="w-12 bg-transparent border-none text-right font-bold focus:ring-0 outline-none"
                            />
                            <span className="font-bold text-slate-500">%</span>
                            </div>
                        </div>
                    </header>

                    {/* Gráfico Visual de Distribución */}
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-8">
                        <h3 className="text-[10px] font-black text-slate-400 mb-4 uppercase tracking-widest">Distribución del Precio</h3>
                        <div className="h-6 w-full bg-slate-100 rounded-full flex overflow-hidden shadow-inner">
                            <div 
                            className="bg-blue-500 h-full transition-all duration-500" 
                            title={`Costo Real (Mat+Proc): ${((totals.productionCost / totals.finalPrice) * 100).toFixed(1)}%`}
                            style={{ width: `${(totals.productionCost / totals.finalPrice) * 100}%` }}
                            ></div>
                            <div 
                            className="bg-green-500 h-full transition-all duration-500" 
                            title={`Utilidad Total: ${((totals.profit / totals.finalPrice) * 100).toFixed(1)}%`}
                            style={{ width: `${(totals.profit / totals.finalPrice) * 100}%` }}
                            ></div>
                            {includeISV && (
                                <div 
                                className="bg-amber-500 h-full transition-all duration-500" 
                                title={`Impuestos: ${((totals.isvAmount / totals.finalPrice) * 100).toFixed(1)}%`}
                                style={{ width: `${(totals.isvAmount / totals.finalPrice) * 100}%` }}
                                ></div>
                            )}
                        </div>
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] font-bold uppercase tracking-tighter">
                            <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            <span className="text-slate-500">Costo Real</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span className="text-slate-500">Utilidad</span>
                            </div>
                            {includeISV && (
                                <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                                <span className="text-slate-500">ISV ({isvRate}%)</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-12">
                    
                        {/* Columna de Entradas */}
                        <div className="lg:col-span-2 space-y-8">
                            
                            {/* --- SECCIÓN MATERIALES --- */}
                            <section className={`bg-white rounded-2xl shadow-sm border transition-colors overflow-visible z-20 relative ${editingMaterialId ? 'border-amber-400 ring-2 ring-amber-100' : 'border-slate-200'}`}>
                            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                                <h2 className="font-semibold flex items-center gap-2 text-slate-700">
                                <Package size={20} className="text-blue-500" />
                                {editingMaterialId ? <span className="text-amber-600">Editando Material</span> : 'Materiales'}
                                </h2>
                                <div className="flex items-center gap-2">
                                {loadingCatalog && (
                                    <span className="flex items-center gap-1 text-[10px] text-slate-400 bg-white px-2 py-1 rounded-full border">
                                    <Loader2 size={10} className="animate-spin" /> Cargando...
                                    </span>
                                )}
                                <span className="text-xs font-bold px-3 py-1 bg-blue-100 text-blue-700 rounded-full" title="Costo Total Materiales">
                                    Costo: {formatCurrency(totals.matTotal)}
                                </span>
                                </div>
                            </div>
                            
                            <div className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6 items-start">
                                
                                {/* Buscador Material */}
                                <div className="md:col-span-5 relative" ref={materialDropdownRef}>
                                    <div className="relative flex items-center gap-2">
                                    <div className="relative w-full">
                                        <input 
                                            type="text"
                                            placeholder="Buscar material..."
                                            className="w-full p-2 pl-9 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
                                            value={newMaterial.name}
                                            onChange={e => {
                                            setNewMaterial({...newMaterial, name: e.target.value});
                                            setShowMaterialDropdown(true);
                                            }}
                                            onFocus={() => setShowMaterialDropdown(true)}
                                        />
                                        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                                        {materialCatalog.length > 0 && (
                                            <ChevronDown size={14} className="absolute right-3 top-3.5 text-slate-400 pointer-events-none opacity-50" />
                                        )}
                                    </div>
                                    <button 
                                        onClick={() => openCatalog('material')}
                                        className="p-2 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
                                        title="Ver todo el catálogo"
                                    >
                                        <List size={20} />
                                    </button>
                                    </div>

                                    {showMaterialDropdown && filteredMaterials.length > 0 && (
                                    <ul className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                        {filteredMaterials.map((item, idx) => (
                                        <li 
                                            key={idx}
                                            onClick={() => selectMaterialItem(item)}
                                            className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-sm border-b border-slate-50 last:border-0"
                                        >
                                            <div className="font-medium text-slate-700">{item.name}</div>
                                            <div className="flex justify-between mt-1 text-xs">
                                            <span className="text-slate-500">{item.unit}</span>
                                            <span className="font-semibold text-blue-600">
                                                {formatCurrency(item.cost)}
                                                {item.sheetWidth > 0 ? ' /hoja' : ''}
                                            </span>
                                            </div>
                                        </li>
                                        ))}
                                    </ul>
                                    )}
                                </div>

                                <select 
                                    className="md:col-span-3 p-2 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={newMaterial.unit}
                                    onChange={e => setNewMaterial({...newMaterial, unit: e.target.value})}
                                >
                                    {MATERIAL_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                </select>

                                <div className="md:col-span-4 relative">
                                    <span className="absolute left-3 top-2 text-slate-400 text-xs font-bold">L.</span>
                                    <input 
                                    type="number"
                                    placeholder={newMaterial.applyMargin ? "Costo Unitario" : "Precio Venta Unitario"}
                                    className={`w-full p-2 pl-6 border rounded-lg focus:ring-2 outline-none ${newMaterial.applyMargin ? 'focus:ring-blue-500 border-slate-200' : 'focus:ring-green-500 border-green-200 bg-green-50'}`}
                                    value={newMaterial.cost}
                                    onChange={e => setNewMaterial({...newMaterial, cost: e.target.value})}
                                    />
                                    {newMaterial.originalPrice && (
                                    <span className="absolute right-2 top-2.5 text-blue-400 pointer-events-none opacity-50"><Info size={14}/></span>
                                    )}
                                </div>
                                
                                {/* Inputs dinámicos Material */}
                                {newMaterial.unit === 'Área (in²)' ? (
                                    <>
                                    <div className="md:col-span-3 relative">
                                        <input 
                                            type="number"
                                            placeholder="Ancho"
                                            className="w-full p-2 pr-12 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-blue-50/30"
                                            value={newMaterial.width}
                                            onChange={e => setNewMaterial({...newMaterial, width: e.target.value})}
                                        />
                                        <UnitSelect 
                                            value={newMaterial.widthUnit} 
                                            onChange={(val) => setNewMaterial({...newMaterial, widthUnit: val})} 
                                        />
                                    </div>
                                    <div className="md:col-span-3 relative">
                                        <input 
                                            type="number"
                                            placeholder="Alto"
                                            className="w-full p-2 pr-12 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-blue-50/30"
                                            value={newMaterial.height}
                                            onChange={e => setNewMaterial({...newMaterial, height: e.target.value})}
                                        />
                                        <UnitSelect 
                                            value={newMaterial.heightUnit} 
                                            onChange={(val) => setNewMaterial({...newMaterial, heightUnit: val})} 
                                        />
                                    </div>
                                    <div className="md:col-span-3">
                                        <input 
                                            type="number"
                                            placeholder="Cant."
                                            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={newMaterial.quantity}
                                            onChange={e => setNewMaterial({...newMaterial, quantity: e.target.value})}
                                        />
                                    </div>
                                    </>
                                ) : (
                                    <div className="md:col-span-3">
                                        <input 
                                        type="number"
                                        placeholder="Cantidad"
                                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={newMaterial.quantity}
                                        onChange={e => setNewMaterial({...newMaterial, quantity: e.target.value})}
                                        />
                                    </div>
                                )}

                                {/* Checkbox Aplicar Utilidad */}
                                <div className="md:col-span-9 flex items-center gap-2">
                                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none bg-slate-100 px-3 py-2 rounded-lg hover:bg-slate-200 transition-colors w-fit">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${newMaterial.applyMargin ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-slate-300'}`}>
                                        {newMaterial.applyMargin && <CheckSquare size={12} />}
                                        </div>
                                        <input 
                                        type="checkbox" 
                                        className="hidden"
                                        checked={newMaterial.applyMargin}
                                        onChange={e => setNewMaterial({...newMaterial, applyMargin: e.target.checked})}
                                        />
                                        <span className={newMaterial.applyMargin ? '' : 'font-bold text-green-700'}>
                                            {newMaterial.applyMargin ? "Aplicar Utilidad Global" : "Precio Fijo Manual (Incluye Utilidad)"}
                                        </span>
                                    </label>
                                </div>

                                <div className="md:col-span-3 flex justify-end gap-2">
                                    {editingMaterialId && (
                                        <button 
                                            onClick={cancelEditMaterial}
                                            className="bg-slate-200 hover:bg-slate-300 text-slate-600 px-3 py-2 rounded-lg transition-colors shadow-sm flex items-center justify-center active:scale-95"
                                            title="Cancelar"
                                        >
                                            <X size={20} />
                                        </button>
                                    )}
                                    <button 
                                    onClick={addOrUpdateMaterial}
                                    className={`${editingMaterialId ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'} text-white px-3 py-2 rounded-lg transition-colors shadow-sm flex items-center justify-center active:scale-95 gap-2 w-full`}
                                    >
                                    {editingMaterialId ? <Save size={20} /> : <Plus size={20} />}
                                    <span className="md:hidden">{editingMaterialId ? 'Actualizar' : 'Agregar'}</span>
                                    </button>
                                </div>
                                </div>

                                {/* Tabla Materiales */}
                                {materials.length > 0 && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="text-slate-400 border-b border-slate-100">
                                        <th className="pb-3 w-8"></th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider">Item</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-center">Medidas</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-center">Cant.</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-right">
                                            {materials.some(m => !m.applyMargin) ? "Valor/Precio" : "Costo Unit."}
                                        </th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-right">Subtotal</th>
                                        <th className="pb-3 w-20 text-center">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {materials.map((m, idx) => {
                                        // Calculamos el valor visual (sea costo o precio)
                                        const mult = m.unit === 'Área (in²)' 
                                            ? (m.calcWidth * m.calcHeight) 
                                            : 1;
                                        const totalMult = mult * m.quantity;
                                        const visualSubtotal = totalMult * m.cost;
                                        
                                        const isEditing = editingMaterialId === m.id;
                                        return (
                                            <tr 
                                            key={m.id} 
                                            className={`border-b border-slate-50 last:border-0 transition-colors ${isEditing ? 'bg-amber-50' : 'hover:bg-slate-50/50'}`}
                                            draggable
                                            onDragStart={(e) => { dragItem.current = idx; e.dataTransfer.effectAllowed = "move"; }}
                                            onDragEnter={(e) => { dragOverItem.current = idx; }}
                                            onDragEnd={handleSortMaterials}
                                            onDragOver={(e) => e.preventDefault()}
                                            >
                                            <td className="py-2 text-center text-slate-300">
                                                <GripVertical size={16} className="cursor-move hover:text-blue-500 mx-auto" />
                                            </td>
                                            <td className="py-2 font-medium text-slate-700">
                                                <div className="flex items-center gap-2">
                                                {m.applyMargin ? (
                                                    <TrendingUp size={14} className="text-slate-300" title="Utilidad Global Aplicada" />
                                                ) : (
                                                    <DollarSign size={14} className="text-green-600 font-bold" title="Precio Fijo (Utilidad Manual)" />
                                                )}
                                                {m.name}
                                                {isEditing && <span className="text-[9px] bg-amber-200 text-amber-800 px-1 rounded">Editando</span>}
                                                </div>
                                            </td>
                                            <td className="py-2 text-center text-slate-500 text-xs">
                                                {m.unit === 'Área (in²)' 
                                                    ? `${m.inputWidth}${m.inputWidthUnit} × ${m.inputHeight}${m.inputHeightUnit}` 
                                                    : '-'}
                                            </td>
                                            <td className="py-2 text-center text-slate-600 font-mono">{m.quantity}</td>
                                            <td className="py-2 text-right text-slate-600 text-xs">
                                                {formatSmallCurrency(m.cost)}
                                                <span className="text-[9px] text-slate-400 ml-1">
                                                {m.unit === 'Área (in²)' ? '/in²' : '/u'}
                                                </span>
                                            </td>
                                            <td className={`py-2 text-right font-bold ${m.applyMargin ? 'text-slate-800' : 'text-green-700'}`}>
                                                {formatCurrency(visualSubtotal)}
                                            </td>
                                            <td className="py-2 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => handleEditMaterial(m)} className="text-slate-400 hover:text-amber-500 transition-colors" title="Editar">
                                                        <Pencil size={16} />
                                                    </button>
                                                    <button onClick={() => removeMaterial(m.id)} className="text-slate-300 hover:text-red-500 transition-colors" title="Eliminar">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                            </tr>
                                        );
                                        })}
                                    </tbody>
                                    </table>
                                </div>
                                )}
                            </div>
                            </section>

                            {/* --- SECCIÓN PROCESOS --- */}
                            <section className={`bg-white rounded-2xl shadow-sm border transition-colors overflow-visible z-10 relative ${editingProcessId ? 'border-amber-400 ring-2 ring-amber-100' : 'border-slate-200'}`}>
                            <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
                                <h2 className="font-semibold flex items-center gap-2 text-slate-700">
                                <Clock size={20} className="text-purple-500" />
                                {editingProcessId ? <span className="text-amber-600">Editando Proceso</span> : 'Procesos'}
                                </h2>
                                <span className="text-xs font-bold px-3 py-1 bg-purple-100 text-purple-700 rounded-full" title="Costo Total Procesos">
                                Costo: {formatCurrency(totals.procTotal)}
                                </span>
                            </div>
                            
                            <div className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-6 items-start">
                                
                                {/* Buscador Proceso */}
                                <div className="md:col-span-5 relative" ref={processDropdownRef}>
                                    <div className="relative flex items-center gap-2">
                                    <div className="relative w-full">
                                        <input 
                                            type="text"
                                            placeholder="Buscar proceso..."
                                            className="w-full p-2 pl-9 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none transition-shadow"
                                            value={newProcess.name}
                                            onChange={e => {
                                            setNewProcess({...newProcess, name: e.target.value});
                                            setShowProcessDropdown(true);
                                            }}
                                            onFocus={() => setShowProcessDropdown(true)}
                                        />
                                        <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                                        {processCatalog.length > 0 && (
                                            <ChevronDown size={14} className="absolute right-3 top-3.5 text-slate-400 pointer-events-none opacity-50" />
                                        )}
                                    </div>
                                    <button 
                                        onClick={() => openCatalog('process')}
                                        className="p-2 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors"
                                        title="Ver todo el catálogo"
                                    >
                                        <List size={20} />
                                    </button>
                                    </div>

                                    {showProcessDropdown && filteredProcesses.length > 0 && (
                                    <ul className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                                        {filteredProcesses.map((item, idx) => (
                                        <li 
                                            key={idx}
                                            onClick={() => selectProcessItem(item)}
                                            className="px-4 py-2 hover:bg-purple-50 cursor-pointer text-sm border-b border-slate-50 last:border-0"
                                        >
                                            <div className="font-medium text-slate-700">{item.name}</div>
                                            <div className="flex justify-between mt-1 text-xs">
                                                <span className="text-slate-500">{item.unit}</span>
                                                <span className="font-semibold text-purple-600">
                                                    {item.cost > 0 ? formatCurrency(item.cost) : '---'}
                                                </span>
                                            </div>
                                        </li>
                                        ))}
                                    </ul>
                                    )}
                                </div>

                                <select 
                                    className="md:col-span-3 p-2 border rounded-lg bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    value={newProcess.unit}
                                    onChange={e => setNewProcess({...newProcess, unit: e.target.value})}
                                >
                                    {PROCESS_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                </select>

                                <div className="md:col-span-4 relative">
                                    <span className="absolute left-3 top-2 text-slate-400 text-xs font-bold">L.</span>
                                    <input 
                                        type="number"
                                        placeholder={newProcess.applyMargin ? "Costo Unitario" : "Precio Venta Unitario"}
                                        className={`w-full p-2 pl-6 border rounded-lg focus:ring-2 outline-none ${newProcess.applyMargin ? 'focus:ring-purple-500 border-slate-200' : 'focus:ring-green-500 border-green-200 bg-green-50'}`}
                                        value={newProcess.cost}
                                        onChange={e => setNewProcess({...newProcess, cost: e.target.value})}
                                    />
                                </div>

                                {/* Inputs dinámicos Proceso */}
                                {newProcess.unit === 'Área (in²)' ? (
                                    <>
                                        <div className="md:col-span-3 relative">
                                            <input 
                                                type="number"
                                                placeholder="Ancho"
                                                className="w-full p-2 pr-12 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-purple-50/30"
                                                value={newProcess.width}
                                                onChange={e => setNewProcess({...newProcess, width: e.target.value})}
                                            />
                                            <UnitSelect 
                                                value={newProcess.widthUnit} 
                                                onChange={(val) => setNewProcess({...newProcess, widthUnit: val})} 
                                            />
                                        </div>
                                        <div className="md:col-span-3 relative">
                                            <input 
                                                type="number"
                                                placeholder="Alto"
                                                className="w-full p-2 pr-12 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none bg-purple-50/30"
                                                value={newProcess.height}
                                                onChange={e => setNewProcess({...newProcess, height: e.target.value})}
                                            />
                                            <UnitSelect 
                                                value={newProcess.heightUnit} 
                                                onChange={(val) => setNewProcess({...newProcess, heightUnit: val})} 
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <input 
                                                type="number"
                                                placeholder="Cant."
                                                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                                value={newProcess.quantity}
                                                onChange={e => setNewProcess({...newProcess, quantity: e.target.value})}
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div className="md:col-span-3 relative">
                                        <input 
                                            type="number"
                                            placeholder={getLabel(newProcess.unit, 'qty')}
                                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-purple-500 outline-none ${newProcess.unit === 'Lineal (in)' ? 'pr-12' : ''}`}
                                            value={newProcess.quantity}
                                            onChange={e => setNewProcess({...newProcess, quantity: e.target.value})}
                                        />
                                        {newProcess.unit === 'Lineal (in)' && (
                                            <UnitSelect 
                                                value={newProcess.qtyUnit} 
                                                onChange={(val) => setNewProcess({...newProcess, qtyUnit: val})} 
                                            />
                                        )}
                                    </div>
                                )}

                                {/* Checkbox Aplicar Utilidad */}
                                <div className="md:col-span-9 flex items-center gap-2">
                                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-600 select-none bg-slate-100 px-3 py-2 rounded-lg hover:bg-slate-200 transition-colors w-fit">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${newProcess.applyMargin ? 'bg-purple-500 border-purple-500 text-white' : 'bg-white border-slate-300'}`}>
                                        {newProcess.applyMargin && <CheckSquare size={12} />}
                                        </div>
                                        <input 
                                        type="checkbox" 
                                        className="hidden"
                                        checked={newProcess.applyMargin}
                                        onChange={e => setNewProcess({...newProcess, applyMargin: e.target.checked})}
                                        />
                                        <span className={newProcess.applyMargin ? '' : 'font-bold text-green-700'}>
                                            {newProcess.applyMargin ? "Aplicar Utilidad Global" : "Precio Fijo Manual (Incluye Utilidad)"}
                                        </span>
                                    </label>
                                </div>

                                <div className="md:col-span-3 flex justify-end gap-2">
                                    {editingProcessId && (
                                        <button 
                                            onClick={cancelEditProcess}
                                            className="bg-slate-200 hover:bg-slate-300 text-slate-600 px-3 py-2 rounded-lg transition-colors shadow-sm flex items-center justify-center active:scale-95"
                                            title="Cancelar"
                                        >
                                            <X size={20} />
                                        </button>
                                    )}
                                    <button 
                                    onClick={addOrUpdateProcess}
                                    className={`${editingProcessId ? 'bg-amber-500 hover:bg-amber-600' : 'bg-purple-600 hover:bg-purple-700'} text-white px-3 py-2 rounded-lg transition-colors shadow-sm flex items-center justify-center active:scale-95 gap-2 w-full`}
                                    >
                                    {editingProcessId ? <Save size={20} /> : <Plus size={20} />}
                                    <span className="md:hidden">{editingProcessId ? 'Actualizar' : 'Agregar'}</span>
                                    </button>
                                </div>
                                </div>

                                {/* Tabla Procesos */}
                                {processes.length > 0 && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="text-slate-400 border-b border-slate-100">
                                        <th className="pb-3 w-8"></th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider">Proceso</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-center">Tipo</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-center">Detalle</th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-right">
                                            {processes.some(p => !p.applyMargin) ? "Valor/Precio" : "Costo Unit."}
                                        </th>
                                        <th className="pb-3 font-semibold uppercase text-[10px] tracking-wider text-right">Subtotal</th>
                                        <th className="pb-3 w-20 text-center">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {processes.map((p, idx) => {
                                        // Calculamos el valor visual
                                        let mult = 1;
                                        if (p.unit === 'Lineal (in)') mult = p.calcQuantity;
                                        else if (p.unit === 'Área (in²)') mult = p.calcWidth * p.calcHeight * (p.quantity || 1);
                                        else mult = (p.calcQuantity || p.quantity);

                                        const visualSubtotal = mult * p.cost;
                                        const detail = p.unit === 'Área (in²)' 
                                            ? `${p.inputWidth}${p.inputWidthUnit} × ${p.inputHeight}${p.inputHeightUnit}`
                                            : (p.unit === 'Lineal (in)' ? `${p.inputQty}${p.inputQtyUnit}` : `${p.inputQty} u`);

                                        const isEditing = editingProcessId === p.id;

                                        return (
                                            <tr 
                                            key={p.id} 
                                            className={`border-b border-slate-50 last:border-0 transition-colors ${isEditing ? 'bg-amber-50' : 'hover:bg-slate-50/50'}`}
                                            draggable
                                            onDragStart={(e) => { dragItem.current = idx; e.dataTransfer.effectAllowed = "move"; }}
                                            onDragEnter={(e) => { dragOverItem.current = idx; }}
                                            onDragEnd={handleSortProcesses}
                                            onDragOver={(e) => e.preventDefault()}
                                            >
                                            <td className="py-2 text-center text-slate-300">
                                                <GripVertical size={16} className="cursor-move hover:text-purple-500 mx-auto" />
                                            </td>
                                            <td className="py-2 font-medium text-slate-700">
                                                <div className="flex items-center gap-2">
                                                {p.applyMargin ? (
                                                    <TrendingUp size={14} className="text-slate-300" title="Utilidad Global Aplicada" />
                                                ) : (
                                                    <DollarSign size={14} className="text-green-600 font-bold" title="Precio Fijo (Utilidad Manual)" />
                                                )}
                                                {p.name}
                                                {isEditing && <span className="text-[9px] bg-amber-200 text-amber-800 px-1 rounded">Editando</span>}
                                                </div>
                                            </td>
                                            <td className="py-2 text-center text-slate-500 text-xs">{p.unit}</td>
                                            <td className="py-2 text-center text-slate-600 font-mono text-xs">{detail}</td>
                                            <td className="py-2 text-right text-slate-600 text-xs">
                                                {formatSmallCurrency(p.cost)}
                                            </td>
                                            <td className={`py-2 text-right font-bold ${p.applyMargin ? 'text-slate-800' : 'text-green-700'}`}>
                                                {formatCurrency(visualSubtotal)}
                                            </td>
                                            <td className="py-2 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button onClick={() => handleEditProcess(p)} className="text-slate-400 hover:text-amber-500 transition-colors" title="Editar">
                                                        <Pencil size={16} />
                                                    </button>
                                                    <button onClick={() => removeProcess(p.id)} className="text-slate-300 hover:text-red-500 transition-colors" title="Eliminar">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                            </tr>
                                        );
                                        })}
                                    </tbody>
                                    </table>
                                </div>
                                )}
                            </div>
                            </section>
                        </div>

                        {/* Columna de Resumen (Sidebar) */}
                        <div className="space-y-6">
                            <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl sticky top-8">
                                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                                <Settings2 size={24} className="text-blue-400" />
                                Resumen
                                </h2>
                                
                                <div className="space-y-4 mb-8">
                                <div className="flex justify-between items-center text-slate-400">
                                    <span className="text-xs uppercase font-bold tracking-tight">Costo Materiales:</span>
                                    <span className="text-white font-medium">{formatCurrency(totals.matTotal)}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-400">
                                    <span className="text-xs uppercase font-bold tracking-tight">Costo Mano de obra:</span>
                                    <span className="text-white font-medium">{formatCurrency(totals.procTotal)}</span>
                                </div>
                                
                                <div className="h-px bg-slate-800 my-2"></div>
                                
                                <div className="flex justify-between items-center text-slate-300">
                                    <span className="text-xs uppercase font-bold tracking-tight">Costo Prod. Real:</span>
                                    <span className="text-slate-200 font-semibold">{formatCurrency(totals.productionCost)}</span>
                                </div>
                                <div className="flex justify-between items-center text-green-400">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] uppercase font-bold tracking-widest">Utilidad Total (Real)</span>
                                    </div>
                                    <span className="font-bold">+{formatCurrency(totals.profit)}</span>
                                </div>

                                <div className="h-px bg-slate-800 my-2"></div>

                                {/* Subtotal antes de impuestos */}
                                <div className="flex justify-between items-center text-white">
                                    <span className="text-xs uppercase font-bold tracking-tight">Subtotal Venta:</span>
                                    <span className="font-bold">{formatCurrency(totals.salesPrice)}</span>
                                </div>

                                {/* Control de ISV */}
                                <div className="bg-slate-800 rounded-lg p-3 border border-slate-700">
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <div className={`w-8 h-4 rounded-full relative transition-colors ${includeISV ? 'bg-blue-500' : 'bg-slate-600'}`}>
                                            <input 
                                                type="checkbox" 
                                                className="hidden" 
                                                checked={includeISV} 
                                                onChange={e => setIncludeISV(e.target.checked)} 
                                            />
                                            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform ${includeISV ? 'left-[18px]' : 'left-0.5'}`}></div>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <span className="text-xs font-bold text-slate-300">ISV</span>
                                            {includeISV && (
                                                <input 
                                                    type="number"
                                                    value={isvRate}
                                                    onChange={e => setIsvRate(e.target.value)}
                                                    className="w-8 bg-transparent text-xs text-blue-400 font-bold border-b border-blue-500/50 focus:outline-none text-center p-0"
                                                />
                                            )}
                                            <span className="text-xs font-bold text-slate-400">%</span>
                                        </div>
                                        </label>
                                        <span className={`font-medium ${includeISV ? 'text-white' : 'text-slate-600'}`}>
                                            {includeISV ? `+${formatCurrency(totals.isvAmount)}` : '$0.00'}
                                        </span>
                                    </div>
                                    {includeISV && (
                                        <p className="text-[9px] text-slate-500 mt-1 pl-1">Impuesto sobre ventas calculado sobre el precio sugerido.</p>
                                    )}
                                </div>
                                </div>

                                <div className="bg-blue-600/20 p-5 rounded-xl border border-blue-500/30 mb-6 text-center">
                                <p className="text-[10px] text-blue-300 mb-1 uppercase tracking-widest font-black">Precio Total Final</p>
                                <p className="text-4xl font-black text-white">{formatCurrency(totals.finalPrice)}</p>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mb-4">
                                    <button 
                                        onClick={handleNewQuoteClick}
                                        className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 border border-slate-600 col-span-2"
                                    >
                                        <FilePlus size={14} />
                                        Nueva Cotización
                                    </button>
                                    <button 
                                        onClick={exportJSON}
                                        className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 border border-slate-600"
                                    >
                                        <FileJson size={14} />
                                        Guardar Respaldo
                                    </button>
                                    <button 
                                        onClick={triggerImport}
                                        className="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95 border border-slate-600"
                                    >
                                        <Upload size={14} />
                                        Cargar Respaldo
                                    </button>
                                    <input type="file" ref={fileInputRef} onChange={handleImportJSON} className="hidden" accept=".json"/>
                                </div>

                                <div className="flex items-start gap-2 p-3 bg-slate-800 rounded-lg text-slate-400 text-[10px] leading-relaxed">
                                <AlertCircle size={14} className="shrink-0 text-amber-500" />
                                <span>
                                    <strong>Info:</strong> Si desmarcas "Utilidad Global" en un ítem, el sistema calculará su ganancia restando el Costo Original del Precio Manual que ingresaste.
                                </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            
            {/* PLACEHOLDER PARA OTRAS VISTAS */}
            {activeView !== 'calculator' && (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <div className="bg-slate-100 p-8 rounded-full mb-4">
                        {activeView === 'history' && <History size={48} />}
                        {activeView === 'settings' && <Settings2 size={48} />}
                        {activeView === 'reports' && <PieChart size={48} />}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-600 mb-2 capitalize">
                        {activeView === 'history' ? 'Historial de Cotizaciones' : activeView === 'settings' ? 'Configuración' : 'Reportes'}
                    </h2>
                    <p className="max-w-md text-center">Esta función estará disponible próximamente en tu nueva aplicación integrada.</p>
                    <button 
                        onClick={() => setActiveView('calculator')}
                        className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Volver a la Calculadora
                    </button>
                </div>
            )}
            
            <footer className="py-6 text-center text-slate-400 text-[10px] uppercase tracking-widest font-bold print:hidden">
                Calculadora Pro &copy; {new Date().getFullYear()} - Sistema Dimensional (Pulgadas)
            </footer>
        </div>
      </main>

       {/* MODAL DE CATÁLOGO */}
       {showCatalogModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className={`p-4 border-b flex justify-between items-center ${catalogType === 'material' ? 'bg-blue-50 border-blue-100' : 'bg-purple-50 border-purple-100'}`}>
              <div className="flex flex-col">
                <h3 className={`text-lg font-bold flex items-center gap-2 ${catalogType === 'material' ? 'text-blue-700' : 'text-purple-700'}`}>
                   {catalogType === 'material' ? <Package size={20}/> : <Clock size={20}/>}
                   Catálogo de {catalogType === 'material' ? 'Materiales' : 'Procesos'}
                </h3>
                <p className="text-xs text-slate-500">Selecciona uno o varios ítems para añadir a tu cotización.</p>
              </div>
              <button 
                onClick={() => setShowCatalogModal(false)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Search */}
            <div className="p-4 border-b bg-white">
                <div className="relative">
                    <input 
                        type="text" 
                        placeholder={`Buscar en ${catalogType === 'material' ? 'materiales' : 'procesos'}...`}
                        className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-slate-300 outline-none"
                        value={catalogSearchTerm}
                        onChange={(e) => setCatalogSearchTerm(e.target.value)}
                        autoFocus
                    />
                    <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                </div>
            </div>

            {/* Modal List */}
            <div className="flex-1 overflow-y-auto p-2">
                {filteredCatalogItems.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 flex flex-col items-center">
                        <AlertCircle size={32} className="mb-2 opacity-50"/>
                        <p>No se encontraron resultados.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-1">
                        {filteredCatalogItems.map((item, idx) => {
                            const isSelected = selectedCatalogItems.some(i => i.name === item.name);
                            return (
                                <div 
                                    key={idx} 
                                    onClick={() => toggleCatalogItem(item)}
                                    className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer transition-all ${
                                        isSelected 
                                        ? (catalogType === 'material' ? 'bg-blue-50 border-blue-300 ring-1 ring-blue-300' : 'bg-purple-50 border-purple-300 ring-1 ring-purple-300')
                                        : 'bg-white border-slate-100 hover:bg-slate-50'
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                            isSelected 
                                            ? (catalogType === 'material' ? 'bg-blue-500 border-blue-500' : 'bg-purple-500 border-purple-500') 
                                            : 'border-slate-300 bg-white'
                                        }`}>
                                            {isSelected && <CheckSquare size={14} className="text-white" />}
                                        </div>
                                        <div>
                                            <p className={`font-medium text-sm ${isSelected ? 'text-slate-900' : 'text-slate-700'}`}>{item.name}</p>
                                            <p className="text-xs text-slate-400">{item.unit}</p>
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                                        {formatCurrency(item.cost)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t bg-slate-50 flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500">
                    {selectedCatalogItems.length} ítems seleccionados
                </span>
                <div className="flex gap-2">
                    <button 
                        onClick={() => setShowCatalogModal(false)}
                        className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg text-sm font-medium transition-colors"
                    >
                        Cancelar
                    </button>
                    <button 
                        onClick={confirmCatalogSelection}
                        disabled={selectedCatalogItems.length === 0}
                        className={`px-4 py-2 rounded-lg text-sm font-bold text-white transition-all shadow-sm ${
                            selectedCatalogItems.length === 0 
                            ? 'bg-slate-300 cursor-not-allowed' 
                            : (catalogType === 'material' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700')
                        }`}
                    >
                        Agregar Seleccionados
                    </button>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN NUEVA COTIZACIÓN */}
      {showNewQuoteModal && (
        <div className="fixed inset-0 z-[150] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                <div className="flex items-center gap-3 mb-4 text-amber-600">
                    <AlertCircle size={32} />
                    <h3 className="text-xl font-bold text-slate-800">Nueva Cotización</h3>
                </div>
                
                <p className="text-slate-600 mb-6 text-sm leading-relaxed">
                    Estás a punto de borrar todos los datos actuales para iniciar una nueva cotización. 
                    <br/><br/>
                    <strong>¿Deseas guardar un respaldo antes de continuar?</strong>
                </p>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={() => confirmNewQuote(true)}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                        <Save size={18} />
                        Guardar Respaldo y Limpiar
                    </button>
                    <button 
                        onClick={() => confirmNewQuote(false)}
                        className="w-full py-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                        <Trash2 size={18} />
                        Limpiar sin Guardar
                    </button>
                    <button 
                        onClick={() => setShowNewQuoteModal(false)}
                        className="w-full py-2 text-slate-400 hover:text-slate-600 font-medium text-sm transition-colors mt-2"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
      )}
      
    </div>
  );
};

export default App;