"use client";

import { useClerk } from "@clerk/nextjs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  ChevronsLeftRight,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface Props {
  name: string | null;
  email: string;
  imageUrl: string | null;
}

export function UserMenu({ name, email, imageUrl }: Props) {
  const router = useRouter();
  const { signOut } = useClerk();
  const initials = (name ?? email)
    .split(/[ @]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-sm"
        >
          <Avatar className="size-7">
            <AvatarImage src={imageUrl ?? undefined} alt={name ?? email} />
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start text-left min-w-0 flex-1">
            <span className="truncate text-sm font-medium leading-none">
              {name ?? "User"}
            </span>
            <span className="truncate text-xs text-muted-foreground leading-tight">
              {email}
            </span>
          </div>
          <ChevronsLeftRight className="ml-auto size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] min-w-56" align="start" side="top">
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3" />
          <span>Nimbus AI</span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/analytics")}>
          <BarChart3 className="size-3.5" /> Analytics
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => router.push("/settings")}>
          <Settings className="size-3.5" /> Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOut(() => router.push("/"))}>
          <LogOut className="size-3.5" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
