import {
  Activity, ArrowDownLeft, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, BadgeCheck, Banknote, Bath, BedDouble, Bell, BookOpen,
  Box, Briefcase, BriefcaseBusiness, Building, Building2, Cable, Calculator, Calendar, CalendarCheck, Camera, Car, ChartColumn, ChartLine,
  ChartPie, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, CircleAlert, CircleCheck, CirclePlay, ClipboardCheck, Clock, Coins, Copy, Cpu,
  CreditCard, Database, Download, Dumbbell, Ellipsis, ExternalLink, Eye, EyeOff, Factory, FileCheck, FileSignature, FileText, Filter, Fingerprint,
  Gauge, Globe, Handshake, HardHat, Heart, History, House, Image, Inbox, Info, KeyRound, Landmark, Layers, LayoutDashboard, LayoutGrid,
  List, ListChecks, Lock, LogOut, Map, MapPin, Maximize, Maximize2, MessageCircle, Minimize2, Minus, Monitor, Moon, Network, Percent, Phone,
  PiggyBank, Play, Plug, Plus, QrCode, Receipt, RefreshCw, Repeat, RotateCcw, Route, Ruler, Scale, ScanFace, Search, Send, Server, Settings,
  Share, Shield, ShieldCheck, SlidersHorizontal, Smartphone, Sofa, Sparkles, Split, Stamp, Star, Sun, Table, Timer, TrendingDown, TrendingUp,
  TriangleAlert, Truck, Upload, User, UserCheck, UserRound, Users, UsersRound, Vault, Wallet, Waves, Wifi, Workflow, Wrench, X, Zap, Signal,
  Building as BuildingIcon, Hammer, Leaf, PanelLeft, Command, ArrowUp, ArrowDown, Calendar as CalendarIcon, Hourglass, Pause, Award, Target,
  CircleX, MessageSquare, Undo2,
  ArrowDownRight, ArrowUpDown, Baby, BellRing, Blocks, BookUser, Bookmark, Bug, CalendarClock, CircleUserRound, Delete, DoorClosed, Droplets, Flag, Folder, FolderLock, GraduationCap, IdCard, Languages, Mail, PenLine, Plane, PlugZap, ScanLine, Share2, ShoppingBag, ShoppingCart, Snowflake, Tag, TrainFront, Trees, Video, WashingMachine,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  activity: Activity, "arrow-down-left": ArrowDownLeft, "arrow-left": ArrowLeft, "arrow-left-right": ArrowLeftRight, "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight, "badge-check": BadgeCheck, banknote: Banknote, bath: Bath, "bed-double": BedDouble, bell: Bell, "book-open": BookOpen,
  box: Box, briefcase: Briefcase, "briefcase-business": BriefcaseBusiness, building: Building, "building-2": Building2, cable: Cable, calculator: Calculator,
  calendar: Calendar, "calendar-check": CalendarCheck, camera: Camera, car: Car, "chart-column": ChartColumn, "chart-line": ChartLine, "chart-pie": ChartPie,
  check: Check, "chevron-down": ChevronDown, "chevron-left": ChevronLeft, "chevron-right": ChevronRight, "chevron-up": ChevronUp, circle: Circle,
  "circle-alert": CircleAlert, "circle-check": CircleCheck, "circle-play": CirclePlay, "clipboard-check": ClipboardCheck, clock: Clock, coins: Coins, copy: Copy,
  cpu: Cpu, "credit-card": CreditCard, database: Database, download: Download, dumbbell: Dumbbell, ellipsis: Ellipsis, "external-link": ExternalLink,
  eye: Eye, "eye-off": EyeOff, factory: Factory, "file-check": FileCheck, "file-signature": FileSignature, "file-text": FileText, filter: Filter,
  fingerprint: Fingerprint, gauge: Gauge, globe: Globe, handshake: Handshake, "hard-hat": HardHat, heart: Heart, history: History, house: House,
  image: Image, inbox: Inbox, info: Info, "key-round": KeyRound, landmark: Landmark, layers: Layers, "layout-dashboard": LayoutDashboard,
  "layout-grid": LayoutGrid, list: List, "list-checks": ListChecks, lock: Lock, "log-out": LogOut, map: Map, "map-pin": MapPin, maximize: Maximize,
  "maximize-2": Maximize2, "message-circle": MessageCircle, "minimize-2": Minimize2, minus: Minus, monitor: Monitor, moon: Moon, network: Network,
  percent: Percent, phone: Phone, "piggy-bank": PiggyBank, play: Play, plug: Plug, plus: Plus, "qr-code": QrCode, receipt: Receipt, "refresh-cw": RefreshCw,
  repeat: Repeat, "rotate-ccw": RotateCcw, route: Route, ruler: Ruler, scale: Scale, "scan-face": ScanFace, search: Search, send: Send, server: Server,
  settings: Settings, share: Share, shield: Shield, "shield-check": ShieldCheck, "sliders-horizontal": SlidersHorizontal, smartphone: Smartphone, sofa: Sofa,
  sparkles: Sparkles, split: Split, stamp: Stamp, star: Star, sun: Sun, table: Table, timer: Timer, "trending-down": TrendingDown, "trending-up": TrendingUp,
  "triangle-alert": TriangleAlert, truck: Truck, upload: Upload, user: User, "user-check": UserCheck, "user-round": UserRound, users: Users,
  "users-round": UsersRound, vault: Vault, wallet: Wallet, waves: Waves, wifi: Wifi, workflow: Workflow, wrench: Wrench, x: X, zap: Zap, signal: Signal,
  "building-icon": BuildingIcon, hammer: Hammer, leaf: Leaf, "panel-left": PanelLeft, command: Command, "arrow-up": ArrowUp, "arrow-down": ArrowDown,
  "calendar-icon": CalendarIcon, hourglass: Hourglass, pause: Pause, award: Award, target: Target, "circle-x": CircleX, "message-square": MessageSquare, "undo-2": Undo2, "pie-chart": ChartPie,
  "arrow-down-right": ArrowDownRight, "arrow-up-down": ArrowUpDown, "bell-ring": BellRing, "bug": Bug, "calendar-clock": CalendarClock, "circle-user-round": CircleUserRound, "delete": Delete, "droplets": Droplets, "folder-lock": FolderLock, "languages": Languages, "scan-line": ScanLine, "share-2": Share2, "snowflake": Snowflake, "washing-machine": WashingMachine, "baby": Baby, "blocks": Blocks, "book-user": BookUser, "bookmark": Bookmark, "door-closed": DoorClosed, "flag": Flag, "graduation-cap": GraduationCap, "id-card": IdCard, "mail": Mail, "pen-line": PenLine, "plane": Plane, "plug-zap": PlugZap, "shopping-bag": ShoppingBag, "tag": Tag, "train-front": TrainFront, "trees": Trees, "video": Video, "folder": Folder, "shopping-cart": ShoppingCart,
};

export function Icon({ name, className, strokeWidth = 1.9, ...rest }: { name: string; className?: string; strokeWidth?: number; style?: React.CSSProperties }) {
  const C = MAP[name] ?? Circle;
  return <C className={className ?? "size-4"} strokeWidth={strokeWidth} aria-hidden {...rest} />;
}
