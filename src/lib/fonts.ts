import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-inter-tight" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

/** The site's three families as CSS variables, for the class of <html> (RootShell and the 404). */
export const fontVariables = `${inter.variable} ${interTight.variable} ${mono.variable}`;
