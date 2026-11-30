import * as React from "react";
import {
  AddressBook, AirplaneTilt, ArrowClockwise, ArrowCounterClockwise, ArrowDown, ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowSquareOut,
  ArrowUUpLeft, ArrowUp, ArrowUpRight, ArrowsDownUp, ArrowsIn, ArrowsLeftRight, ArrowsOut, ArrowsSplit, Baby, Backspace,
  Bank, Barbell, Bathtub, Bed, Bell, BellRinging, BookOpen, BookmarkSimple, Brain, Briefcase,
  BriefcaseMetal, Broadcast, Bug, Building, Buildings, Calculator, CalendarBlank, CalendarCheck, CalendarDots, Camera,
  Car, CaretDown, CaretLeft, CaretRight, CaretUp, CellSignalFull, Certificate, ChartBar, ChartLine, ChartLineUp,
  ChartPieSlice, ChatCircleDots, ChatTeardropDots, ChatText, Check, CheckCircle, Checks, Circle, CirclesFour, ClipboardText,
  Clock, ClockCounterClockwise, Coins, Command, Compass, Copy, CornersOut, Couch, Cpu, CreditCard,
  Cube, CurrencyCircleDollar, CurrencyDollar, CurrencyEur, CurrencyGbp, Cursor, Database, DeviceMobile, Door, DotsThree,
  DownloadSimple, Drop, EnvelopeSimple, EnvelopeSimpleOpen, Export, Eye, EyeSlash, Factory, FileArrowDown, FilePlus,
  FileText, FileXls, FilmStrip, Fingerprint, Fire, Flag, Flame, FlowArrow, Folder, FolderLock,
  Funnel, FunnelSimple, Gauge, Gavel, GearSix, Gift, GitBranch, Globe, GlobeHemisphereEast, GraduationCap,
  Graph, GridFour, Hammer, HandCoins, HandPalm, Handshake, HardDrives, HardHat, Hash, Headset,
  Heart, Hourglass, House, IdentificationCard, Image, ImageSquare, Info, Key, Leaf, Lightbulb,
  Lightning, LightningSlash, List, ListChecks, ListNumbers, Lock, LockKey, MagicWand, MagnifyingGlass, MapPin,
  MapTrifold, Medal, Megaphone, Microphone, Minus, Money, Monitor, Moon, Package, PaperPlaneTilt,
  Path, Pause, PauseCircle, PenNib, PencilSimple, Percent, Phone, PiggyBank, Play, PlayCircle,
  Plug, PlugCharging, Plugs, Plus, PresentationChart, Printer, Pulse, QrCode, Receipt, Repeat,
  Robot, Ruler, Scales, Scan, SealCheck, ShareNetwork, Shield, ShieldCheck, ShieldWarning, ShoppingBag,
  ShoppingCart, SidebarSimple, SignIn, SignOut, Signature, SimCard, SlidersHorizontal, Smiley, Snowflake, Sparkle,
  SpeakerHigh, SpeakerSlash, SquaresFour, Stack, Stamp, Star, Storefront, Sun, Table, Tag,
  Target, Terminal, ThumbsUp, Timer, Train, Translate, Trash, Tray, Tree, TrendDown,
  TrendUp, Trophy, Truck, UploadSimple, User, UserCheck, UserCircle, UserFocus, UserGear, UserMinus,
  UserPlus, Users, UsersThree, Vault, VideoCamera, Wallet, Warning, WarningCircle, WashingMachine, Waves,
  WebhooksLogo, WifiHigh, Wrench, X, XCircle,
} from "@phosphor-icons/react";
import type { Icon as PhIcon, IconWeight } from "@phosphor-icons/react";

/* One icon set across Amlak: Phosphor. Small icons in controls use the regular weight; icons at feature size use
   the duotone weight, which gives tiles and empty states their depth; active tabs use fill. */

const MAP: Record<string, PhIcon> = {
  "activity": Pulse, "arrow-down-left": ArrowDownLeft, "arrow-left": ArrowLeft, "arrow-left-right": ArrowsLeftRight, "arrow-right": ArrowRight, "arrow-up-right": ArrowUpRight, "badge-check": SealCheck, "banknote": Money, "bath": Bathtub, "bed-double": Bed, "bell": Bell, "book-open": BookOpen, "box": Package, "briefcase": Briefcase, "briefcase-business": BriefcaseMetal, "building": Building, "building-2": Buildings, "cable": Plugs, "calculator": Calculator, "calendar": CalendarBlank, "calendar-check": CalendarCheck, "camera": Camera, "car": Car, "chart-column": ChartBar, "chart-line": ChartLine, "chart-pie": ChartPieSlice, "check": Check, "chevron-down": CaretDown, "chevron-left": CaretLeft, "chevron-right": CaretRight, "chevron-up": CaretUp, "circle": Circle, "circle-alert": WarningCircle, "circle-check": CheckCircle, "circle-play": PlayCircle, "clipboard-check": ClipboardText, "clock": Clock, "coins": Coins, "copy": Copy, "cpu": Cpu, "credit-card": CreditCard, "database": Database, "download": DownloadSimple, "dumbbell": Barbell, "ellipsis": DotsThree, "external-link": ArrowSquareOut, "eye": Eye, "eye-off": EyeSlash, "factory": Factory, "file-check": Certificate, "file-signature": Signature, "file-text": FileText, "filter": Funnel, "fingerprint": Fingerprint, "gauge": Gauge, "globe": Globe, "handshake": Handshake, "hard-hat": HardHat, "heart": Heart, "history": ClockCounterClockwise, "house": House, "image": Image, "inbox": Tray, "info": Info, "key-round": Key, "landmark": Bank, "layers": Stack, "layout-dashboard": SquaresFour, "layout-grid": GridFour, "list": List, "list-checks": ListChecks, "lock": Lock, "log-out": SignOut, "map": MapTrifold, "map-pin": MapPin, "maximize": CornersOut, "maximize-2": ArrowsOut, "message-circle": ChatCircleDots, "minimize-2": ArrowsIn, "minus": Minus, "monitor": Monitor, "moon": Moon, "network": Graph, "percent": Percent, "phone": Phone, "piggy-bank": PiggyBank, "play": Play, "plug": Plug, "plus": Plus, "qr-code": QrCode, "receipt": Receipt, "refresh-cw": ArrowClockwise, "repeat": Repeat, "rotate-ccw": ArrowCounterClockwise, "route": Path, "ruler": Ruler, "scale": Scales, "scan-face": UserFocus, "search": MagnifyingGlass, "send": PaperPlaneTilt, "server": HardDrives, "settings": GearSix, "share": Export, "shield": Shield, "shield-check": ShieldCheck, "sliders-horizontal": SlidersHorizontal, "smartphone": DeviceMobile, "sofa": Couch, "sparkles": Sparkle, "split": ArrowsSplit, "stamp": Stamp, "star": Star, "sun": Sun, "table": Table, "timer": Timer, "trending-down": TrendDown, "trending-up": TrendUp, "triangle-alert": Warning, "truck": Truck, "upload": UploadSimple, "user": User, "user-check": UserCheck, "user-round": UserCircle, "users": Users, "users-round": UsersThree, "vault": Vault, "wallet": Wallet, "waves": Waves, "wifi": WifiHigh, "workflow": FlowArrow, "wrench": Wrench, "x": X, "zap": Lightning, "signal": CellSignalFull, "building-icon": Building, "hammer": Hammer, "leaf": Leaf, "panel-left": SidebarSimple, "command": Command, "arrow-up": ArrowUp, "arrow-down": ArrowDown, "calendar-icon": CalendarBlank, "hourglass": Hourglass, "pause": Pause, "award": Medal, "target": Target, "circle-x": XCircle, "message-square": ChatText, "undo-2": ArrowUUpLeft, "pie-chart": ChartPieSlice, "smile": Smiley, "check-check": Checks, "headphones": Headset, "log-in": SignIn, "user-plus": UserPlus, "key": Key, "webhook": WebhooksLogo, "terminal": Terminal, "radio": Broadcast, "pause-circle": PauseCircle, "play-circle": PlayCircle, "gift": Gift, "sim": SimCard, "printer": Printer, "file-down": FileArrowDown, "arrow-down-up": ArrowsDownUp, "refresh-ccw": ArrowCounterClockwise, "shield-alert": ShieldWarning, "user-x": UserMinus, "mail-check": EnvelopeSimpleOpen, "clipboard-list": ClipboardText, "list-filter": FunnelSimple, "git-branch": GitBranch, "lock-keyhole": LockKey, "banknote-arrow-up": HandCoins, "circle-dollar-sign": CurrencyCircleDollar, "euro": CurrencyEur, "pound-sterling": CurrencyGbp, "dollar-sign": CurrencyDollar, "globe-2": GlobeHemisphereEast, "wand": MagicWand, "file-plus": FilePlus, "image-plus": ImageSquare, "hash": Hash, "flame": Flame, "zap-off": LightningSlash, "octagon-pause": HandPalm, "candlestick-chart": ChartLineUp, "file-spreadsheet": FileXls, "boxes": Cube, "chart-area": PresentationChart, "gavel": Gavel, "megaphone": Megaphone, "list-ordered": ListNumbers, "pencil": PencilSimple, "trash-2": Trash, "store": Storefront, "user-cog": UserGear, "arrow-down-right": ArrowDownRight, "arrow-up-down": ArrowsDownUp, "bell-ring": BellRinging, "bug": Bug, "calendar-clock": CalendarDots, "circle-user-round": UserCircle, "delete": Backspace, "droplets": Drop, "folder-lock": FolderLock, "languages": Translate, "scan-line": Scan, "share-2": ShareNetwork, "snowflake": Snowflake, "washing-machine": WashingMachine, "baby": Baby, "blocks": Cube, "book-user": AddressBook, "bookmark": BookmarkSimple, "door-closed": Door, "flag": Flag, "graduation-cap": GraduationCap, "id-card": IdentificationCard, "mail": EnvelopeSimple, "pen-line": PenNib, "plane": AirplaneTilt, "plug-zap": PlugCharging, "shopping-bag": ShoppingBag, "tag": Tag, "train-front": Train, "trees": Tree, "video": VideoCamera, "folder": Folder, "shopping-cart": ShoppingCart, "robot": Robot, "users-three": UsersThree, "heart-fill": Heart, "bookmark-fill": BookmarkSimple, "chat-ai": ChatTeardropDots, "film": FilmStrip, "stories": CirclesFour, "compass": Compass, "fire": Fire, "trophy": Trophy, "microphone": Microphone, "image-square": ImageSquare, "volume": SpeakerHigh, "volume-off": SpeakerSlash, "cursor": Cursor, "magic": MagicWand, "thumbs-up": ThumbsUp, "lightbulb": Lightbulb, "brain": Brain,
};

const SMALL = /(^|\s)size-(3|3\.5|4|\[1[0-7]px\])(\s|$)/;

export function Icon({ name, className, weight, style }: { name: string; className?: string; strokeWidth?: number; weight?: IconWeight; style?: React.CSSProperties }) {
  const C = MAP[name] ?? Circle;
  const cls = className ?? "size-4";
  const w: IconWeight = weight ?? (SMALL.test(cls) ? "regular" : "duotone");
  return <C className={cls} weight={w} style={style} aria-hidden />;
}

export const ICON_NAMES = Object.keys(MAP);
