"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Url } from "next/dist/shared/lib/router/router";

const navItems = [
    {
        id: "home",
        label: "Campaign",
        href: "/"
    }
]

export default function Navbar() {
    const pathname = usePathname();
    const isActive = (path: Url) => pathname === path;

    return (
        <nav className="navbar">
            <Link href="/" className="text-lg md:text-3xl font-bold">
                HVOeM
            </Link>
            <ul className="flex justify-end items-center gap-4">
                {navItems.map((eachItem) => (
                    <Link href={eachItem.href} key={eachItem.id}>
                        {eachItem.label}
                    </Link>
                ))}
            </ul>
        </nav>
    );
}