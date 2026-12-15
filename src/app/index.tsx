import type * as React from "react";
import type { ScreenProps } from "@/screens/shared";
import { AppHome } from "./home";
import { Explore, Saved } from "./search";
import { PropertyPage } from "./listing";
import { MortgageHub, PreApproval, Offers } from "./mortgage";
import { DealRoom } from "./deal";
import { MyHome } from "./rent";
import { Properties, OwnedProperty } from "./owner";
import { Invest, Asset, FundPage } from "./invest";
import { Portfolio, Wallet } from "./money";
import { Account, Deals } from "./account";
import { Onboarding, KycStatus } from "./onboarding";
import { Chats, ChatScreen } from "./chats";
import { Assistant } from "./assistant";
import { Reels, Community } from "./social";
import { Notifications } from "./notify";
import { Learn } from "./learn";

/** The Amlak app's screens. Customers see these inside the phone; workspaces keep their own desktop screens. */
export const APP_SCREENS: Record<string, React.ComponentType<ScreenProps>> = {
  "c.home": AppHome,
  "c.explore": Explore,
  "c.saved": Saved,
  "c.property": PropertyPage,
  "c.finance": MortgageHub,
  "c.preapprove": PreApproval,
  "c.offers": Offers,
  "c.deal": DealRoom,
  "c.rent": MyHome,
  "c.owner": Properties,
  "c.ownprop": OwnedProperty,
  "c.invest": Invest,
  "c.asset": Asset,
  "c.fund": FundPage,
  "c.portfolio": Portfolio,
  "c.wallet": Wallet,
  "c.profile": Account,
  "c.activity": Deals,
  "c.onboarding": Onboarding,
  "c.kyc": KycStatus,
  "c.chats": Chats,
  "c.chat": ChatScreen,
  "c.assistant": Assistant,
  "c.reels": Reels,
  "c.community": Community,
  "c.notifications": Notifications,
  "c.learn": Learn,
};
