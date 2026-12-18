import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:"BIKO Magic Companion",description:"Meet BIKO in an interactive, private prototype.",icons:{icon:"/biko/front.webp"}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
