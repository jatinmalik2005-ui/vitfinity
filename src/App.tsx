import React, { useState, useEffect, useCallback, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Tractor, 
  Factory, 
  Warehouse, 
  Store, 
  Home, 
  Zap, 
  RefreshCcw, 
  TrendingUp, 
  AlertTriangle,
  Lightbulb,
  Coins,
  Package,
  Users,
  Sparkles,
  Leaf,
  Award
} from 'lucide-react';

// --- Types & Constants ---
const STAGES = [
  { id: 'farm', name: 'Plantation', icon: Tractor, color: '#2D5A27', emoji: '🌳' },
  { id: 'factory', name: 'Roastery', icon: Factory, color: '#4E342E', emoji: '🔥' },
  { id: 'warehouse', name: 'Packaging', icon: Warehouse, color: '#8D6E63', emoji: '📦' },
  { id: 'store', name: 'Coffee Shop', icon: Store, color: '#BDB76B', emoji: '☕' },
  { id: 'customer', name: 'Coffee Lovers', icon: Home, color: '#D2691E', emoji: '😊' },
];

const SHIP_ICONS = ['🚜', '🚛', '🚚', '🛵'];

const MAX_STOCK = 10;
const SHIP_QTY = 1;
const PROFIT = 25;
const WIN_GOAL = 15;

const DISRUPTIONS = [
  { id: 'FROST', icon: '❄️', title: 'Crop Frost!', text: 'Too cold! Coffee trees are growing 50% slower.', effect: 'slow_farm', affectedStage: 'farm' },
  { id: 'RAIN', icon: '🌧️', title: 'Heavy Rain!', text: 'Tropical storm! Roads are slippery and slow.', effect: 'slow_farm', affectedStage: 'farm' },
  { id: 'HEATWAVE', icon: '☀️', title: 'Heatwave!', text: 'Beans are drying too fast! Harvesting is slower.', effect: 'slow_farm', affectedStage: 'farm' },
  { id: 'BREAKDOWN', icon: '🛠️', title: 'Machine Error!', text: 'Roastery is down! Packaging delayed.', effect: 'block_factory', affectedStage: 'factory' },
  { id: 'PORT', icon: '🚢', title: 'Port Delay!', text: 'Shipping containers are stuck! Delivery to shop delayed.', effect: 'block_store', affectedStage: 'warehouse' },
  { id: 'RUSH', icon: '⏰', title: 'Morning Rush!', text: 'Everyone needs caffeine! Demand has DOUBLED!', effect: 'extra_demand', affectedStage: 'customer' },
];

const TIPS = [
  "COMMODITIES: Coffee beans, gold, and oil are commodities. Their prices change based on the market!",
  "SUPPLY: Supply is how much coffee is available in the entire supply chain.",
  "DEMAND: Demand is how much coffee the customers actually want to buy right now.",
  "SHORTAGE: When demand is higher than supply, prices go UP! Coffee becomes more valuable.",
  "SURPLUS: When supply is much higher than demand, there's too much coffee. Prices go DOWN!"
];

// --- Components ---

const WeatherOverlay = memo(({ type }: { type: string | null }) => {
  if (!type || (type !== 'FROST' && type !== 'RAIN' && type !== 'HEATWAVE')) return null;
  
  if (type === 'HEATWAVE') {
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.2, 0] }}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute inset-0 bg-orange-400 mix-blend-overlay pointer-events-none z-20"
      />
    );
  }

  const icon = type === 'FROST' ? '❄️' : '💧';
  const count = type === 'FROST' ? 20 : 40;
  
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {[...Array(count)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ y: -50, x: `${Math.random() * 100}%`, opacity: 0 }}
          animate={{ 
            y: 1000, 
            opacity: [0, 0.4, 0.4, 0],
            rotate: type === 'FROST' ? 360 : 0
          }}
          transition={{ 
            duration: type === 'RAIN' ? 1 : 8, 
            repeat: Infinity, 
            delay: i * (type === 'RAIN' ? 0.05 : 0.4),
            ease: "linear"
          }}
          className={`absolute ${type === 'RAIN' ? 'text-[8px] text-blue-400 font-bold' : 'text-xl grayscale'}`}
          style={{ opacity: 0.2 }}
        >
          {icon}
        </motion.div>
      ))}
    </div>
  );
});

const StageDisruptionIndicator = memo(({ disruption }: { disruption: any }) => (
  <motion.div
    initial={{ opacity: 0, y: 10, scale: 0.8 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, scale: 0.8 }}
    className="absolute -top-12 left-1/2 -translate-x-1/2 z-30"
  >
    <div className="bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter flex items-center gap-1.5 shadow-lg border-2 border-white whitespace-nowrap">
      <motion.span
        animate={{ rotate: [0, -15, 15, 0] }}
        transition={{ repeat: Infinity, duration: 0.5 }}
      >
        {disruption.icon}
      </motion.span>
      {disruption.id === 'BREAKDOWN' ? 'UNDER REPAIR' : disruption.title}
    </div>
    <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-red-500 mx-auto" />
  </motion.div>
));

const Transporter = memo(({ fromIdx, emoji, isSlow, weather }: { fromIdx: number, emoji: string, isSlow: boolean, weather: string | null }) => (
  <motion.div
    initial={{ x: "-20%", opacity: 0, scale: 0.5 }}
    animate={{ 
      x: ["0%", "450%"], 
      opacity: [0, 1, 1, 0],
      scale: [0.8, 1.2, 1.2, 0.8],
      y: [0, -12, 0, -12, 0] 
    }}
    transition={{ 
      duration: isSlow ? 2.5 : 1.2, 
      ease: "easeInOut",
    }}
    className="absolute top-1/2 left-0 -translate-y-1/2 z-20 pointer-events-none text-4xl flex items-center gap-1"
  >
    <div className="relative">
      <span className="drop-shadow-[0_4px_4px_rgba(0,0,0,0.2)]">{emoji}</span>
      {/* Dynamic weather effects on the truck */}
      {weather === 'FROST' && (
        <motion.span 
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="absolute -top-2 -right-2 text-xs"
        >
          ❄️
        </motion.span>
      )}
      {weather === 'RAIN' && (
        <div className="absolute -bottom-1 inset-x-0 flex justify-around">
          {[1, 2, 3].map(i => (
            <motion.div
              key={i}
              animate={{ 
                y: [0, -10, 0], 
                x: [0, i % 2 === 0 ? 5 : -5, 0],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.5]
              }}
              transition={{ duration: 0.3, repeat: Infinity, delay: i * 0.1 }}
              className="text-[10px] text-blue-400"
            >
              💧
            </motion.div>
          ))}
        </div>
      )}
      {weather === 'HEATWAVE' && (
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 1, repeat: Infinity }}
          className="absolute -inset-2 bg-yellow-400/20 blur-md rounded-full -z-10"
        />
      )}
    </div>
    {/* Speed lines or splash effects */}
    {!isSlow && !weather && (
      <motion.div 
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: [0, 0.5, 0], x: -30 }}
        transition={{ duration: 0.3, repeat: Infinity }}
        className="h-1 w-6 bg-slate-300 rounded-full blur-[1px]"
      />
    )}
  </motion.div>
));

const ProgressBar = memo(({ value, color }: { value: number, color: string }) => (
  <div className="w-full bg-slate-100 h-6 rounded-full overflow-hidden border-2 border-slate-200 relative shadow-inner">
    <motion.div
      className="h-full"
      style={{ backgroundColor: color }}
      initial={{ width: 0 }}
      animate={{ width: `${(value / MAX_STOCK) * 100}%` }}
      transition={{ type: "spring", stiffness: 100, damping: 15 }}
    />
    <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-slate-700 drop-shadow-sm">
      {Math.round(value)}/{MAX_STOCK}
    </div>
  </div>
));

const FeedbackText = memo(({ text, color, x, y, onComplete }: { text: string, color: string, x: number, y: number, onComplete: () => void }) => (
  <motion.div
    initial={{ opacity: 0, y: y, x: x }}
    animate={{ opacity: 1, y: y - 100 }}
    exit={{ opacity: 0 }}
    onAnimationComplete={onComplete}
    className="fixed pointer-events-none z-50 font-black text-2xl drop-shadow-md"
    style={{ color }}
  >
    {text}
  </motion.div>
));

export default function App() {
  const [stocks, setStocks] = useState([0, 0, 0, 0]); // Farm, Factory, Warehouse, Store
  const [qualities, setQualities] = useState([70, 70, 70, 70]); // Quality per stage (0-100)
  const [money, setMoney] = useState(0);
  const [deliveries, setDeliveries] = useState(0);
  const [fed, setFed] = useState(0);
  const [demand, setDemand] = useState(3);
  const [isAuto, setIsAuto] = useState(false);
  const [log, setLog] = useState<{ id: number, text: string, type: string, badge: string }[]>([]);
  const [currentTip, setCurrentTip] = useState(0);
  const [activeDisruption, setActiveDisruption] = useState<any>(null);
  const [feedbacks, setFeedbacks] = useState<{ id: number, text: string, color: string, x: number, y: number }[]>([]);
  const [animations, setAnimations] = useState<{ id: number, fromIdx: number, emoji: string, isSlow: boolean, weather: string | null }[]>([]);
  const [isWon, setIsWon] = useState(false);
  
  const actionCounter = useRef(0);
  const nextDisruptionAt = useRef(8);

  const totalInventory = stocks.reduce((a, b) => a + b, 0);
  const currentDemand = activeDisruption?.id === 'SALE' || activeDisruption?.id === 'RUSH' ? demand * 2 : demand;
  const marketStatus = totalInventory < currentDemand ? "Shortage" : (totalInventory > currentDemand * 3 ? "Surplus" : "Balanced");
  const marketColor = marketStatus === "Shortage" ? "#EF4444" : (marketStatus === "Surplus" ? "#F59E0B" : "#10B981");

  // Keep latest state in refs for intervals to prevent stale closures and unnecessary re-renders
  const stateRef = useRef({ stocks, currentDemand });
  stateRef.current = { stocks, currentDemand };

  // --- Handlers ---

  const triggerAnimation = (fromIdx: number, emoji: string) => {
    const id = Date.now() + Math.random();
    const isSlow = activeDisruption?.effect === 'block_store' && fromIdx === 2;
    const weather = activeDisruption?.id || null;
    setAnimations(prev => [...prev, { id, fromIdx, emoji, isSlow, weather }]);
    setTimeout(() => {
      setAnimations(prev => prev.filter(a => a.id !== id));
    }, 3000);
  };

  const addFeedback = (text: string, color: string, x?: number, y?: number) => {
    const id = Date.now();
    setFeedbacks(prev => [...prev, { id, text, color, x: x || window.innerWidth / 2, y: y || window.innerHeight / 2 }]);
    setTimeout(() => setFeedbacks(prev => prev.filter(f => f.id !== id)), 1000);
  };

  const addLog = useCallback((text: string, badge: string, type: string) => {
    setLog(prev => [{ id: Date.now(), text, badge, type }, ...prev].slice(0, 5));
  }, []);

  const triggerDisruption = useCallback(() => {
    const event = DISRUPTIONS[Math.floor(Math.random() * DISRUPTIONS.length)];
    setActiveDisruption(event);
    
    if (event.effect === 'lose_stock') {
      setStocks(prev => {
        const next = [...prev];
        next[0] = Math.max(0, next[0] - 2);
        return next;
      });
      // Disease also lowers quality
      setQualities(prev => {
        const next = [...prev];
        next[0] = Math.max(10, next[0] - 20);
        return next;
      });
    }

    if (event.id === 'FROST') {
      setQualities(prev => {
        const next = [...prev];
        next[0] = Math.max(10, next[0] - 15);
        return next;
      });
    }

    setTimeout(() => setActiveDisruption(null), 6000);
  }, []);

  const handleAction = () => {
    actionCounter.current += 1;
    if (actionCounter.current >= nextDisruptionAt.current) {
      triggerDisruption();
      actionCounter.current = 0;
      nextDisruptionAt.current = Math.floor(Math.random() * 5) + 8;
    }
  };

  const grow = (e?: React.MouseEvent) => {
    if (stocks[0] >= MAX_STOCK) return;
    const amount = activeDisruption?.effect === 'slow_farm' ? 0.5 : 1;
    setStocks(prev => {
      const next = [...prev];
      next[0] = Math.min(MAX_STOCK, next[0] + amount);
      return next;
    });
    // Harvesting maintains high quality unless disrupted
    setQualities(prev => {
      const next = [...prev];
      const baseQ = activeDisruption?.effect === 'slow_farm' ? 50 : 75;
      // Blend new quality with existing
      const total = stocks[0] + amount;
      next[0] = ((stocks[0] * prev[0]) + (amount * baseQ)) / total;
      return next;
    });
    addLog("🌱 Harvested beans", "+1 Unit", "farm");
    handleAction();
  };

  const organicCare = (e?: React.MouseEvent) => {
    if (money < 50) {
      addLog("❌ Not enough funds", "$50 req.", "system");
      addFeedback("Need $50!", "#EF4444", e?.clientX, e?.clientY);
      return;
    }
    setMoney(m => m - 50);
    setQualities(prev => {
      const next = [...prev];
      next[0] = Math.min(100, next[0] + 20);
      return next;
    });
    addLog("✨ Organic Care", "+20 Quality", "farm");
    addFeedback("Quality Up!", "#4ADE80", e?.clientX, e?.clientY);
    handleAction();
  };

  const ship = (fromIdx: number, e?: React.MouseEvent) => {
    if (activeDisruption?.effect === 'block_store' && fromIdx === 2) return;
    if (activeDisruption?.effect === 'block_factory' && fromIdx === 1) return;
    if (stocks[fromIdx] < 1 || stocks[fromIdx + 1] >= MAX_STOCK) return;

    const actualQty = Math.min(stocks[fromIdx], SHIP_QTY, MAX_STOCK - stocks[fromIdx + 1]);
    
    // Trigger Animation
    triggerAnimation(fromIdx, SHIP_ICONS[fromIdx]);

    setTimeout(() => {
      setStocks(prev => {
        const next = [...prev];
        next[fromIdx] -= actualQty;
        next[fromIdx + 1] = Math.min(MAX_STOCK, next[fromIdx + 1] + actualQty);
        return next;
      });

      setQualities(prev => {
        const next = [...prev];
        const destStock = stocks[fromIdx + 1];
        const sourceQual = prev[fromIdx];
        const destQual = prev[fromIdx + 1];
        
        const totalDestAtEnd = destStock + actualQty;
        if (totalDestAtEnd > 0) {
          next[fromIdx+1] = ((destStock * destQual) + (actualQty * sourceQual)) / totalDestAtEnd;
        }
        return next;
      })
      
      setDeliveries(d => d + 1);
      addLog(`📦 Delivered to ${STAGES[fromIdx + 1].name}`, "+1 Unit", STAGES[fromIdx + 1].id);
    }, activeDisruption?.effect === 'block_store' && fromIdx === 2 ? 2500 : 800);

    handleAction();
  };

  const sell = (e?: React.MouseEvent) => {
    if (stocks[3] < currentDemand) return;

    // Trigger Animation (Scooter to customer)
    triggerAnimation(3, SHIP_ICONS[3]);

    const qualityAtShop = qualities[3];
    const qualityMultiplier = qualityAtShop > 80 ? 2 : (qualityAtShop > 50 ? 1.5 : 1);
    // Dynamic profit multiplier based on market balance
    // If Shortage, higher profit. If Oversupplied, lower profit per unit due to "market glut"
    const marketMultiplier = marketStatus === "Shortage" ? 1.5 : (marketStatus === "Surplus" ? 0.7 : 1);
    const earned = Math.floor(currentDemand * PROFIT * qualityMultiplier * marketMultiplier);
    
    setTimeout(() => {
      setStocks(prev => {
        const next = [...prev];
        next[3] -= currentDemand;
        return next;
      });

      setMoney(m => m + earned);
      setFed(f => f + 1);
      const qualityLabel = qualityAtShop > 80 ? "PREMIUM ✨" : (qualityAtShop > 50 ? "GOURMET ☕" : "STANDARD 🏺");
      const marketLabel = marketStatus === "Surplus" ? " (Glut Price⬇️)" : (marketStatus === "Shortage" ? " (High Demand Price⬆️)" : "");
      addLog(`☕ Served ${qualityLabel}${marketLabel}`, `+$${earned}`, "customer");
      
      if (fed + 1 >= WIN_GOAL) setIsWon(true);
    }, 800);

    addFeedback(`+$${earned}`, "#D2691E", e?.clientX, e?.clientY);
    setDemand(Math.floor(Math.random() * 3) + 2);
    handleAction();
  };

  const reset = () => {
    setStocks([0, 0, 0, 0]);
    setQualities([70, 70, 70, 70]);
    setMoney(0);
    setFed(0);
    setDeliveries(0);
    setIsAuto(false);
    setIsWon(false);
    setLog([]);
  };

  const handlersRef = useRef({ sell, ship, grow });
  handlersRef.current = { sell, ship, grow };

  // --- Effects ---

  useEffect(() => {
    if (!isAuto) return;
    const interval = setInterval(() => {
      const { stocks, currentDemand } = stateRef.current;
      const { sell, ship, grow } = handlersRef.current;
      if (stocks[3] >= currentDemand) sell();
      else if (stocks[2] > 0 && stocks[3] < MAX_STOCK) ship(2);
      else if (stocks[1] > 0 && stocks[2] < MAX_STOCK) ship(1);
      else if (stocks[0] > 0 && stocks[1] < MAX_STOCK) ship(0);
      else grow();
    }, 1200);
    return () => clearInterval(interval);
  }, [isAuto]);

  useEffect(() => {
    const tipInterval = setInterval(() => {
      setCurrentTip(curr => (curr + 1) % TIPS.length);
    }, 10000);
    return () => clearInterval(tipInterval);
  }, []);

  const getRating = () => {
    if (fed >= 10) return "⭐⭐⭐⭐⭐";
    if (fed >= 5) return "⭐⭐⭐⭐";
    if (fed >= 2) return "⭐⭐⭐";
    if (deliveries > 0) return "⭐⭐";
    return "⭐";
  };

  return (
    <div className="min-h-screen bg-[#FFF9F0] text-slate-800 font-['ui-rounded',system-ui] p-4 md:p-8 flex flex-col items-center select-none overflow-hidden">
      
      <AnimatePresence>
        {feedbacks.map(f => (
          <FeedbackText key={f.id} {...f} onComplete={() => {}} />
        ))}
      </AnimatePresence>

      <header className="w-full max-w-6xl flex flex-col md:flex-row justify-between items-center bg-white rounded-3xl p-6 shadow-sm border-b-4 border-[#F3EAD3] mb-8 gap-6">
        <div className="flex items-center gap-5">
          <motion.div 
            whileHover={{ rotate: 10, scale: 1.1 }}
            className="bg-[#4E342E] p-4 rounded-2xl shadow-inner text-4xl"
          >
            ☕
          </motion.div>
          <div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight leading-none uppercase">Coffee Chain Tycoon</h1>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1 italic">Brewing a better world, one bean at a time!</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-4">
          <div className="bg-white border-2 border-slate-100 rounded-2xl px-6 py-2 flex flex-col items-center shadow-sm min-w-[100px]">
             <span className="text-[10px] font-black text-slate-400 h-4 uppercase flex items-center gap-1"><Coins size={12}/> Earnings</span>
             <motion.span 
              key={money}
              initial={{ scale: 1.2, color: "#059669" }}
              animate={{ scale: 1, color: "#059669" }}
              className="text-2xl font-black"
             >${money}</motion.span>
          </div>
          <div className="bg-white border-2 border-slate-100 rounded-2xl px-6 py-2 flex flex-col items-center shadow-sm min-w-[100px]">
             <span className="text-[10px] font-black text-slate-400 h-4 uppercase flex items-center gap-1"><Users size={12}/> Cups Served</span>
             <span className="text-2xl font-black text-[#D2691E] leading-tight">{fed} / {WIN_GOAL}</span>
          </div>
          <div className="bg-[#FEF3C7] border-2 border-[#FBBF24] rounded-2xl px-6 py-2 flex flex-col items-center shadow-sm min-w-[100px]">
             <span className="text-[10px] font-black text-[#B45309] uppercase flex items-center gap-1"><RefreshCcw size={12}/> Rating</span>
             <span className="text-xl leading-none mt-1">{getRating()}</span>
          </div>
          
          <div className="bg-white border-2 border-slate-100 rounded-2xl px-6 py-2 flex flex-col justify-center items-center shadow-sm min-w-[180px] relative overflow-hidden group cursor-help">
             <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: marketColor }} />
             <span className="text-[10px] font-black text-slate-400 h-4 uppercase flex items-center gap-1"><TrendingUp size={12}/> Market Status</span>
             <span className="text-lg font-black uppercase tracking-tighter" style={{ color: marketColor }}>{marketStatus}</span>
             <div className="flex gap-3 mt-1 w-full justify-center">
               <div className="flex flex-col items-center">
                 <div className="text-[8px] font-bold text-slate-400 uppercase">Supply</div>
                 <div className="text-sm font-black">{Math.round(totalInventory)}</div>
               </div>
               <div className="text-slate-300 font-black">-</div>
               <div className="flex flex-col items-center">
                 <div className="text-[8px] font-bold text-slate-400 uppercase">Demand</div>
                 <div className="text-sm font-black">{currentDemand}</div>
               </div>
             </div>
             
             {/* Educational tooltip on hover to explain financial concepts */}
             <div className="absolute inset-0 bg-slate-800 text-white p-3 text-xs font-bold leading-tight flex items-center justify-center text-center transition-all opacity-0 group-hover:opacity-100">
               {marketStatus === 'Shortage' && "Demand > Supply. Prices are HIGH! Sell now for extra profit."}
               {marketStatus === 'Surplus' && "Supply > Demand. Prices are LOW! You created a market glut."}
               {marketStatus === 'Balanced' && "Supply meets Demand. Prices are stable."}
             </div>
          </div>
        </div>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
        
        {/* Supply Chain Visualization */}
        <section className="lg:col-span-12 grid grid-cols-1 md:grid-cols-5 gap-4 relative">
          <WeatherOverlay type={activeDisruption?.id} />
          {STAGES.map((stage, idx) => (
            <React.Fragment key={stage.id}>
              <motion.div
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-[40px] p-6 flex flex-col items-center border-b-8 shadow-xl relative z-10 hover:translate-y-[-4px] transition-transform"
                style={{ borderBottomColor: stage.color }}
              >
                {/* Disruption Indicator */}
                <AnimatePresence>
                  {activeDisruption?.affectedStage === stage.id && (
                    <StageDisruptionIndicator disruption={activeDisruption} />
                  )}
                </AnimatePresence>

                {/* Animation Lane */}
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none h-20">
                  <AnimatePresence>
                    {animations.filter(a => a.fromIdx === idx).map(a => (
                      <Transporter key={a.id} {...a} />
                    ))}
                  </AnimatePresence>
                </div>

                <div className="text-6xl mb-3 drop-shadow-sm">{stage.emoji}</div>
              <h3 className="font-black text-slate-600 text-sm tracking-widest uppercase mb-4">{stage.name}</h3>
              
              {idx < 4 && (
                <div className="w-full space-y-3">
                  <ProgressBar value={stocks[idx]} color={stage.color} />
                  <div className="flex justify-between items-center px-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter flex items-center gap-1">
                      <Sparkles size={10} className={qualities[idx] > 80 ? 'text-amber-400' : 'text-slate-300'}/> 
                      Quality: {Math.round(qualities[idx])}%
                    </span>
                    <span className="text-[10px] font-black text-slate-500 uppercase">
                      {qualities[idx] > 80 ? 'Premium' : (qualities[idx] > 50 ? 'Gourmet' : 'Standard')}
                    </span>
                  </div>
                </div>
              )}
              
                {idx === 4 && (
                  <div className="mb-4 bg-purple-50 px-4 py-2 rounded-2xl border-2 border-purple-100 font-black text-purple-600 text-xs text-center flex flex-col gap-1">
                    <div className="flex justify-between items-center w-full">
                      <span>DEMAND:</span>
                      <span>{currentDemand} <span className="opacity-50">Units</span></span>
                    </div>
                    <div className="h-1.5 w-full bg-purple-200 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (stocks[3] / currentDemand) * 100)}%` }}
                        className="h-full bg-purple-500"
                      />
                    </div>
                  </div>
                )}

              <div className="mt-auto w-full pt-4 space-y-2">
                {idx === 0 && (
                  <>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={grow}
                      disabled={stocks[0] >= MAX_STOCK}
                      className="w-full bg-[#2D5A27] hover:bg-[#1B3B18] text-white font-black py-4 rounded-3xl shadow-[0_6px_0_#0D1F0C] disabled:bg-slate-200 disabled:shadow-[0_4px_0_#94A3B8] disabled:cursor-not-allowed transition-all uppercase text-sm flex items-center justify-center gap-2"
                    >
                      Harvest 🍒
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={organicCare}
                      className="w-full bg-emerald-50 border-2 border-emerald-200 text-emerald-600 font-black py-2 rounded-2xl flex items-center justify-center gap-2 text-[10px] uppercase tracking-wider hover:bg-emerald-100 transition-colors"
                    >
                      <Leaf size={12}/> Organic Care ($50)
                    </motion.button>
                  </>
                )}
                {idx > 0 && idx < 4 && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={(e) => ship(idx - 1, e)}
                    disabled={
                      stocks[idx - 1] < 1 || 
                      stocks[idx] >= MAX_STOCK || 
                      (activeDisruption?.effect === 'block_store' && idx === 3) ||
                      (activeDisruption?.effect === 'block_factory' && idx === 2)
                    }
                    className="w-full text-white font-black py-4 rounded-3xl transition-all uppercase text-sm flex items-center justify-center gap-2"
                    style={{ 
                      backgroundColor: stage.color, 
                      boxShadow: `0 6px 0 ${stage.color}CC`,
                      opacity: (
                        stocks[idx-1] < 1 || 
                        stocks[idx] >= MAX_STOCK || 
                        (activeDisruption?.effect === 'block_store' && idx === 3) ||
                        (activeDisruption?.effect === 'block_factory' && idx === 2)
                      ) ? 0.3 : 1
                    }}
                  >
                    Ship 🚚
                  </motion.button>
                )}
                {idx === 4 && (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={sell}
                    disabled={stocks[3] < (activeDisruption?.id === 'SALE' ? demand * 2 : demand)}
                    className="w-full bg-[#D2691E] hover:bg-[#A0522D] text-white font-black py-4 rounded-3xl shadow-[0_6px_0_#5D2E0F] disabled:bg-slate-200 disabled:shadow-[0_4px_0_#94A3B8] transition-all uppercase text-sm"
                  >
                    SERVE ☕
                  </motion.button>
                )}
              </div>
            </motion.div>
          </React.Fragment>
          ))}

          {/* Connectors (hidden on mobile) */}
          <div className="hidden md:block absolute top-[40%] left-0 w-full h-8 -z-10 px-12">
            <div className="w-full h-full border-t-8 border-dashed border-slate-200 flex justify-around items-center opacity-50">
               {[1,2,3,4].map(i => <div key={i} className="text-slate-300 transform translate-y-[-16px]">▶</div>)}
            </div>
          </div>
        </section>

        {/* Action Log */}
        <section className="lg:col-span-4 flex flex-col h-full">
           <div className="bg-white rounded-[40px] p-6 border-2 border-slate-100 shadow-sm flex-1 flex flex-col">
              <h4 className="card-label flex items-center gap-2 mb-4 text-slate-400 font-black text-[10px] uppercase tracking-widest leading-none">
                <RefreshCcw size={12} /> Live Activity
              </h4>
              <div className="flex-1 overflow-hidden space-y-3">
                <AnimatePresence initial={false}>
                  {log.map(item => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`flex justify-between items-center p-3 rounded-2xl border font-bold text-xs ring-4 ring-white shadow-sm`}
                      style={{ 
                        backgroundColor: `${STAGES.find(s => s.id === item.type)?.color}15`, 
                        color: STAGES.find(s => s.id === item.type)?.color,
                        borderColor: `${STAGES.find(s => s.id === item.type)?.color}30`
                      }}
                    >
                      <span>{item.text}</span>
                      <span className="font-black text-[10px] opacity-80">{item.badge}</span>
                    </motion.div>
                  ))}
                  {log.length === 0 && <div className="text-slate-300 italic text-sm text-center py-12">No activity yet. Grow some food!</div>}
                </AnimatePresence>
              </div>
           </div>
        </section>

        {/* Tip & Events */}
        <section className="lg:col-span-5 flex flex-col gap-6">
           <motion.div 
            layout
            className="bg-sky-50 rounded-[40px] p-8 border-4 border-dashed border-sky-200 flex flex-col items-center justify-center text-center gap-4"
           >
              <motion.div 
                key={currentTip}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center"
              >
                <div className="text-4xl mb-2"><Lightbulb className="text-sky-400 fill-sky-200" size={32}/></div>
                <h5 className="font-black text-sky-400 text-[10px] uppercase tracking-widest mb-2">Did You Know?</h5>
                <p className="text-slate-500 font-bold italic text-sm leading-relaxed max-w-[240px]">
                  "{TIPS[currentTip]}"
                </p>
              </motion.div>
           </motion.div>

           <AnimatePresence>
             {activeDisruption && (
               <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-red-50 rounded-[40px] p-6 border-2 border-red-200 shadow-xl flex items-center gap-5 relative overflow-hidden"
               >
                  <motion.div 
                    animate={{ rotate: [0, -10, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="text-6xl"
                  >
                    {activeDisruption.icon}
                  </motion.div>
                  <div className="flex-1">
                    <h4 className="font-black text-red-600 text-xl tracking-tight uppercase leading-none">{activeDisruption.title}</h4>
                    <p className="text-red-400 font-bold text-xs mt-1">{activeDisruption.text}</p>
                  </div>
                  <motion.div 
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: 6, ease: "linear" }}
                    className="absolute bottom-0 left-0 h-2 bg-red-400/30"
                  />
               </motion.div>
             )}
           </AnimatePresence>
        </section>

        {/* Global Controls */}
        <section className="lg:col-span-3">
           <div className="bg-white rounded-[40px] p-6 border-2 border-slate-100 shadow-sm flex flex-col gap-4 h-full">
              <h4 className="card-label text-[10px] uppercase font-black text-slate-400 mb-2">Command Center</h4>
              <button 
                onClick={() => setIsAuto(!isAuto)}
                className={`w-full border-4 font-black py-5 rounded-3xl flex items-center justify-center gap-3 transition-all text-sm uppercase tracking-wider ${
                  isAuto 
                  ? 'bg-red-50 border-red-500 text-red-500 shadow-[0_6px_0_#ef4444]' 
                  : 'bg-white border-slate-200 text-slate-400 hover:border-sky-400 hover:text-sky-400'
                }`}
              >
                <Zap size={18} className={isAuto ? 'animate-pulse' : ''}/> {isAuto ? 'Auto: ON' : 'Auto: OFF'}
              </button>
              <button 
                onClick={reset}
                className="w-full bg-white border-4 border-slate-200 hover:border-orange-400 text-slate-400 hover:text-orange-400 font-black py-5 rounded-3xl flex items-center justify-center gap-3 transition-all text-sm uppercase tracking-wider"
              >
                <RefreshCcw size={18}/> New Game
              </button>
           </div>
        </section>
      </main>

      <footer className="w-full max-w-6xl mt-8 pt-8 border-t-2 border-slate-100 flex flex-col md:flex-row justify-between items-center text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] gap-4">
        <div className="flex gap-8">
          <span className="flex items-center gap-2"><Package size={14}/> {deliveries} Logistics Ops</span>
          <span className="flex items-center gap-2 text-[#D2691E]"><TrendingUp size={14}/> Roast Level: Master</span>
        </div>
        <span>&copy; 2024 Coffee Chain Tycoon Lab</span>
      </footer>

      {/* Win Celebration Modal */}
      <AnimatePresence>
        {isWon && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ scale: 0.8, y: 50 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[60px] p-12 max-w-lg w-full text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-4 bg-gradient-to-r from-green-400 via-blue-500 to-purple-600" />
              <div className="text-8xl mb-6">🏆</div>
              <h2 className="text-5xl font-black text-slate-800 tracking-tighter leading-none mb-4 uppercase">Barista Legend!</h2>
              <p className="text-slate-500 font-bold mb-8 italic">You mastered the coffee chain and served 15 perfect cups. Amazing work, Tycoon!</p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-50 p-6 rounded-3xl">
                  <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Total Profits</div>
                  <div className="text-3xl font-black text-green-600">${money}</div>
                </div>
                <div className="bg-slate-50 p-6 rounded-3xl">
                  <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Reputation</div>
                  <div className="text-3xl font-black text-[#D2691E]">{getRating()}</div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={reset}
                className="w-full bg-slate-900 text-white font-black py-6 rounded-3xl text-xl shadow-2xl hover:shadow-green-500/20 transition-shadow uppercase tracking-widest"
              >
                Play Again
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
