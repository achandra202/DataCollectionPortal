// src/components/layout/header.tsx
"use client";

import Link from 'next/link';
import Image from 'next/image';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut, UserCircle, LayoutDashboard, FilePlus2, Home, Users, FolderArchive, UserPlus as UserPlusIcon, UserCheck } from 'lucide-react'; // Aliased UserPlus to UserPlusIcon
import { useCurrentUser } from '@/hooks/use-current-user';
import { Skeleton } from '@/components/ui/skeleton';

export default function Header() {
  const { user, isLoading, switchToAdmin, switchToUser, logout } = useCurrentUser();

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <header className="bg-card shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link href={user ? "/dashboard" : "/"} className="flex items-center space-x-3 rtl:space-x-reverse">
          <Image 
            src="/csirlogo.png" // Using a slightly different placeholder for distinction
            alt="CSIR Logo" // Updated Alt text
            width={150} // Adjusted width
            height={50} // Adjusted height
            data-ai-hint="logo council india" // Updated hint
            className="h-10 w-auto" // Keeps height consistent
          />
          <span className="font-headline self-center text-xl font-semibold whitespace-nowrap text-primary">
            Council Of Scientific and Industrial Research
          </span>
        </Link>

        <nav className="flex items-center space-x-4">
          <Button variant="ghost" asChild>
            <Link href={user ? "/dashboard" : "/"}>
              <Home className="mr-2 h-4 w-4" /> Home
            </Link>
          </Button>
          {isLoading ? (
            <Skeleton className="h-10 w-24" />
          ) : user ? (
            <>
              {user.role === 'admin' && user.registrationStatus === 'approved' && (
                <>
                  <Button variant="ghost" asChild>
                    <Link href="/admin/forms/create">
                      <FilePlus2 className="mr-2 h-4 w-4" /> Create Form
                    </Link>
                  </Button>
                  <Button variant="ghost" asChild>
                    <Link href="/admin/users/pending">
                      <UserCheck className="mr-2 h-4 w-4" /> User Approvals
                    </Link>
                  </Button>
                  <Button variant="ghost" asChild>
                    <Link href="/admin/archived">
                      <FolderArchive className="mr-2 h-4 w-4" /> Archived Forms
                    </Link>
                  </Button>
                </>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.avatarUrl} alt={user.name ?? 'User'} />
                      <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                      {user.role === 'admin' && user.registrationStatus === 'approved' && (
                         <p className="text-xs leading-none text-primary-foreground/70 bg-primary/80 px-1.5 py-0.5 rounded-sm w-fit">Administrator</p>
                      )}
                       {user.registrationStatus === 'pending' && (
                        <p className="text-xs leading-none text-amber-600 font-medium">Status: Pending Approval</p>
                      )}
                       {user.registrationStatus === 'rejected' && (
                        <p className="text-xs leading-none text-destructive font-medium">Status: Registration Rejected</p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard"><LayoutDashboard className="mr-2 h-4 w-4" />Dashboard</Link>
                  </DropdownMenuItem>
                   {user.role === 'admin' && user.registrationStatus === 'approved' && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/users/pending"><UserCheck className="mr-2 h-4 w-4" />User Approvals</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/archived"><FolderArchive className="mr-2 h-4 w-4" />Archived Forms</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem asChild>
                     <Link href="#"><UserCircle className="mr-2 h-4 w-4" />Profile</Link>
                  </DropdownMenuItem>
                  {/* Mock role switching for demo - only if approved */ }
                  {user.registrationStatus === 'approved' && ( 
                    process.env.NODE_ENV === 'development' && ( // Only show in dev for easy testing
                        user.role === 'admin' ? (
                        <DropdownMenuItem onClick={switchToUser}>
                            <Users className="mr-2 h-4 w-4" /> Switch to User View (Dev)
                        </DropdownMenuItem>
                        ) : (
                        <DropdownMenuItem onClick={switchToAdmin}>
                            <Users className="mr-2 h-4 w-4" /> Switch to Admin View (Dev)
                        </DropdownMenuItem>
                        )
                    )
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/auth/register">
                  <UserPlusIcon className="mr-2 h-4 w-4" /> Register
                </Link>
              </Button>
              <Button asChild>
                <Link href="/auth/login">
                  <LogIn className="mr-2 h-4 w-4" /> Login
                </Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
