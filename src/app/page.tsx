
"use client";

import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion, AnimatePresence } from "framer-motion";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import {
  AlertCircle,
  ArrowRight,
  Loader,
  LockKeyhole,
  LogOut,
  RotateCw,
  SatelliteDish,
  ShieldCheck,
  ShieldOff,
  User,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Schemas for form validation
const LoginSchema = z.object({
  username: z.string().min(1, { message: "Username is required." }),
  password: z.string().min(1, { message: "Password is required." }),
});

const OrientationSchema = z.object({
  coordinates: z
    .string()
    .startsWith("Gate ", { message: "Must start with 'Gate '." })
    .min(10, { message: "Invalid coordinates format." }),
});

const KeySchema = z.object({
  magneticKey: z.string().min(1, { message: "Magnetic key is required." }),
});

// Gate State Machine
type GateState =
  | "LOCKED"
  | "ORIENTING"
  | "READY_FOR_KEY"
  | "PENDING_AUTH"
  | "ACTIVATING"
  | "ACTIVE"
  | "ERROR";

const CORRECT_MAG_KEY = "MDK_SIG_734";

const GateVisualization = ({
  rotation,
  state,
}: {
  rotation: number;
  state: GateState;
}) => {
  const isSpinning = state === "ORIENTING" || state === "ACTIVATING";
  const isError = state === "ERROR";
  const isActive = state === "ACTIVE";

  const glowColor = useMemo(() => {
    switch (state) {
      case "ACTIVE":
        return "hsl(var(--primary))";
      case "ERROR":
        return "hsl(var(--destructive))";
      case "PENDING_AUTH":
      case "READY_FOR_KEY":
        return "hsl(var(--accent))";
      default:
        return "hsl(var(--background))";
    }
  }, [state]);

  return (
    <div className="relative w-[500px] h-[500px]">
      <motion.div
        className={cn(
          "w-full h-full transition-transform duration-[3000ms] ease-in-out",
          isError && "animate-shake"
        )}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <svg
          viewBox="0 0 400 400"
          className="w-full h-full"
          style={{ "--glow-color": glowColor } as React.CSSProperties}
        >
          <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="8" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
             <filter id="inner-glow">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="5"
                floodColor="var(--glow-color)"
              />
            </filter>
            <radialGradient id="grad-active" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
                <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="grad-ready" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity="0.7" />
                <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="grad-error" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="hsl(var(--destructive))" stopOpacity="0.8" />
                <stop offset="100%" stopColor="hsl(var(--background))" stopOpacity="0" />
            </radialGradient>
          </defs>
          
          {/* Background Glow */}
           <circle cx="200" cy="200" r="190" fill="none" stroke="var(--glow-color)" strokeWidth="2" strokeOpacity="0.5" filter="url(#glow)"/>

          {/* Concentric Rings */}
          <circle cx="200" cy="200" r="190" fill="none" stroke="hsl(var(--border))" strokeWidth="1" />
          <circle cx="200" cy="200" r="180" fill="none" stroke="hsl(var(--border))" strokeWidth="1" strokeOpacity="0.3" />
          
          {/* Rotating Glyphs */}
           <motion.g animate={{ rotate: isSpinning ? 360 : 0 }} transition={{ duration: 10, repeat: Infinity, ease: "linear" }}>
              {[...Array(36)].map((_, i) => (
                <text
                  key={`glyph-outer-${i}`}
                  x="200"
                  y="35"
                  fill="hsl(var(--muted-foreground))"
                  fontSize="10"
                  textAnchor="middle"
                  transform={`rotate(${i * 10}, 200, 200)`}
                  className="font-mono"
                >
                  {String.fromCharCode(48 + (i%10))}
                </text>
              ))}
           </motion.g>
           <motion.g animate={{ rotate: isSpinning ? -360 : 0 }} transition={{ duration: 15, repeat: Infinity, ease: "linear" }}>
              {[...Array(24)].map((_, i) => (
                <text
                  key={`glyph-inner-${i}`}
                  x="200"
                  y="85"
                  fill="hsl(var(--muted-foreground))"
                  fontSize="12"
                  textAnchor="middle"
                  transform={`rotate(${i * 15}, 200, 200)`}
                  className="font-headline"
                >
                  {String.fromCharCode(65 + (i%26))}
                </text>
              ))}
            </motion.g>

          {/* Central Core */}
          <circle cx="200" cy="200" r="100" fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="2"/>
           <circle 
              cx="200" cy="200" r="100" 
              fill={
                state === 'ACTIVE' ? "url(#grad-active)" : 
                (state === 'READY_FOR_KEY' || state === 'PENDING_AUTH') ? "url(#grad-ready)" :
                state === 'ERROR' ? "url(#grad-error)" :
                "transparent"
              }
              className="transition-all duration-500"
           />
           <circle cx="200" cy="200" r="70" fill="none" stroke="hsl(var(--border))" strokeWidth="1" strokeDasharray="5 5" className={cn(isSpinning && "animate-spin-slow")} />
           <circle cx="200" cy="200" r="40" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="1.5" filter="url(#inner-glow)"/>


          {/* Main structure */}
           {[...Array(8)].map((_, i) => (
            <g key={i} transform={`rotate(${i * 45}, 200, 200)`}>
              <path d="M 200 100 L 200 20" stroke="hsl(var(--border))" strokeWidth="3" />
              <path d="M 200 180 L 200 190" stroke="hsl(var(--border))" strokeWidth="5" />
               <circle cx="200" cy="150" r="5" fill="hsl(var(--muted))" />
            </g>
          ))}
            {/* Active State Indicator */}
            <AnimatePresence>
            {isActive && (
                <motion.path
                d="M150 200 a 50 50 0 1 1 100 0 a 50 50 0 1 1 -100 0"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="4"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                exit={{ pathLength: 0, opacity: 0 }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                />
            )}
            </AnimatePresence>
        </svg>
      </motion.div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {state === "LOCKED" && (
          <LockKeyhole className="w-24 h-24 text-muted-foreground/50" />
        )}
        {isError && <ShieldOff className="w-24 h-24 text-destructive" />}
        {isActive && <ShieldCheck className="w-24 h-24 text-primary" />}
      </div>
    </div>
  );
};


const statusInfo: Record<
  GateState,
  {
    icon: React.ReactNode;
    title: string;
    description: string;
    colorClass: string;
  }
> = {
  LOCKED: {
    icon: <LockKeyhole className="text-muted-foreground" />,
    title: "System Locked",
    description: "Ready to accept orientation coordinates.",
    colorClass: "text-muted-foreground",
  },
  ORIENTING: {
    icon: <Loader className="animate-spin text-primary" />,
    title: "Orienting Gate",
    description: "Aligning to specified vector... Please wait.",
    colorClass: "text-primary",
  },
  READY_FOR_KEY: {
    icon: <SatelliteDish className="text-accent" />,
    title: "Orientation Locked",
    description: "Gate is aligned. Awaiting magnetic key for platform activation.",
    colorClass: "text-accent",
  },
  PENDING_AUTH: {
    icon: <User className="text-accent" />,
    title: "Final Authorization Required",
    description: "System is primed. Enter operator credentials and final command to activate the gate.",
    colorClass: "text-accent",
  },
  ACTIVATING: {
    icon: <Loader className="animate-spin text-primary" />,
    title: "Activating Platform",
    description: "Verifying credentials and signature. Intensifying central field.",
    colorClass: "text-primary",
  },
  ACTIVE: {
    icon: <Wifi className="text-primary" />,
    title: "Gate Active",
    description: "Connection established. Welcome, operator.",
    colorClass: "text-primary",
  },
  ERROR: {
    icon: <AlertCircle className="text-destructive" />,
    title: "Security Alert",
    description: "Invalid credentials or key signature. Central field de-cohering. System shutdown.",
    colorClass: "text-destructive",
  },
};

const GateStatus = ({ state }: { state: GateState }) => {
  const { icon, title, description, colorClass } = statusInfo[state];
  return (
    <Card className="w-full max-w-md bg-background/80 backdrop-blur-sm">
      <CardHeader>
        <CardDescription>System Status</CardDescription>
        <CardTitle className={cn("flex items-center gap-2", colorClass)}>
          {icon}
          <span>{title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
};

export default function MarsGatePage() {
  const [gateState, setGateState] = useState<GateState>("LOCKED");
  const [gateRotation, setGateRotation] = useState(0);
  const [username, setUsername] = useState("");
  const { toast } = useToast();

  const loginForm = useForm<z.infer<typeof LoginSchema>>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { username: "", password: "" },
  });

  const orientationForm = useForm<z.infer<typeof OrientationSchema>>({
    resolver: zodResolver(OrientationSchema),
    defaultValues: { coordinates: "" },
  });

  const keyForm = useForm<z.infer<typeof KeySchema>>({
    resolver: zodResolver(KeySchema),
    defaultValues: { magneticKey: "" },
  });

  const onLoginSubmit = (values: z.infer<typeof LoginSchema>) => {
    const { username, password } = values;
    const isDavid = username.toLowerCase() === "davidgomadza" && password === "MARS_GO_FOR_LAUNCH";
    const isAgt = password === "AGT_access_2024"; // Kept for alternate access

    if (isDavid || isAgt) {
      setUsername(isDavid ? "davidgomadza" : "AGT Operative");
      setGateState("ACTIVATING");
       toast({
        title: "Authorization Accepted",
        description: "Final command received. Activating gate sequence.",
      });
      setTimeout(() => {
        setGateState("ACTIVE");
        toast({ title: "Gate Activated", description: `Connection successful. Welcome, ${isDavid ? "davidgomadza" : "AGT Operative"}.` });
      }, 3000);
    } else {
      setGateState("ERROR");
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "Invalid credentials. This attempt has been logged. System shutting down.",
      });
      loginForm.reset();
       setTimeout(() => {
        handleLogout();
      }, 5000);
    }
  };

  const onOrientationSubmit = (values: z.infer<typeof OrientationSchema>) => {
    setGateState("ORIENTING");
    const coordinateString = values.coordinates.replace("Gate ", "");
    const rotationSeed = parseInt(coordinateString.slice(-6), 10);
    const newRotation = isNaN(rotationSeed) ? 0 : rotationSeed % 360;

    setTimeout(() => {
      setGateRotation(newRotation);
      setTimeout(() => {
        setGateState("READY_FOR_KEY");
        toast({ title: "Orientation Set", description: `Gate aligned to ${newRotation.toFixed(2)} degrees.` });
      }, 3000);
    }, 500);
  };
  
  const onKeySubmit = (values: z.infer<typeof KeySchema>) => {
    if (values.magneticKey === CORRECT_MAG_KEY) {
      setGateState("PENDING_AUTH");
      toast({ title: "Key Signature Verified", description: "Awaiting final authorization command." });
    } else {
        setGateState("ERROR");
        toast({
          variant: "destructive",
          title: "Invalid Key Signature",
          description: "The magnetic key is incorrect. System shutting down for security.",
        });
        setTimeout(() => {
           handleLogout();
        }, 5000);
    }
  };

  const handleLogout = () => {
    setGateState("LOCKED");
    setGateRotation(0);
    setUsername("");
    loginForm.reset();
    orientationForm.reset();
    keyForm.reset();
    toast({ title: "System Reset", description: "Securely disconnected and reset to initial state." });
  };
  
  const renderContent = () => {
      return (
          <div className="flex flex-col items-center gap-8 w-full max-w-md">
              <GateStatus state={gateState} />

              <AnimatePresence mode="wait">
                <motion.div
                    key={gateState}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className="w-full"
                >
                    {gateState !== 'PENDING_AUTH' && gateState !== 'ACTIVATING' && gateState !== 'ACTIVE' && (
                        <div className="space-y-8">
                            <Card className={cn("w-full bg-background/80 backdrop-blur-sm", gateState !== 'LOCKED' && 'opacity-50 pointer-events-none')}>
                                <CardHeader>
                                <CardTitle>1. Set Orientation</CardTitle>
                                <CardDescription>Input target coordinates to align the gate.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                <Form {...orientationForm}>
                                    <form onSubmit={orientationForm.handleSubmit(onOrientationSubmit)} className="space-y-4">
                                    <FormField
                                        control={orientationForm.control}
                                        name="coordinates"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                            <Input placeholder="Gate 0008367..." {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <Button type="submit" className="w-full" disabled={gateState !== 'LOCKED'}>
                                        <RotateCw className="mr-2" /> Set Orientation
                                    </Button>
                                    </form>
                                </Form>
                                </CardContent>
                            </Card>

                            <Card className={cn("w-full bg-background/80 backdrop-blur-sm", gateState !== 'READY_FOR_KEY' && 'opacity-50 pointer-events-none')}>
                                <CardHeader>
                                <CardTitle>2. Insert Key</CardTitle>
                                <CardDescription>Insert magnetic key to prime the platform.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                <Form {...keyForm}>
                                    <form onSubmit={keyForm.handleSubmit(onKeySubmit)} className="space-y-4">
                                    <FormField
                                        control={keyForm.control}
                                        name="magneticKey"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                            <Input type="password" placeholder="Magnetic Key Signature" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <Button variant="default" type="submit" className="w-full" disabled={gateState !== 'READY_FOR_KEY'}>
                                        <ArrowRight className="mr-2" /> Prime System
                                    </Button>
                                    </form>
                                </Form>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {gateState === 'PENDING_AUTH' && (
                        <Card className="w-full max-w-md bg-background/80 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle>3. Final Authorization</CardTitle>
                                <CardDescription>Enter credentials and launch command.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Form {...loginForm}>
                                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                                    <FormField
                                    control={loginForm.control}
                                    name="username"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Operator ID</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g., davidgomadza" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                    />
                                    <FormField
                                    control={loginForm.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem>
                                        <FormLabel>Final Command</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="••••••••••••••••" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                        </FormItem>
                                    )}
                                    />
                                    <Button type="submit" className="w-full" disabled={loginForm.formState.isSubmitting}>
                                    Activate Gate <ArrowRight className="ml-2" />
                                    </Button>
                                </form>
                                </Form>
                            </CardContent>
                        </Card>
                    )}
                </motion.div>
             </AnimatePresence>
          </div>
      )
  }

  return (
    <main className="min-h-screen bg-background text-foreground font-body relative flex items-center justify-center p-4 overflow-hidden">
        <div className="absolute inset-0 z-0">
            <GateVisualization state={gateState} rotation={gateRotation} />
        </div>
        <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-20">
            <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold font-headline tracking-wider text-white">DAVIDGOMADZA MARS GATE</h1>
            </div>
            {(gateState === 'ACTIVE' || gateState === 'ERROR') && (
            <div className="flex items-center gap-4">
                {gateState === 'ACTIVE' && <span className="text-sm text-muted-foreground">Operator: <span className="font-bold text-white">{username}</span></span>}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" /> {gateState === 'ERROR' ? 'Reset System' : 'Logout'}
                </Button>
            </div>
            )}
        </header>
        
        <AnimatePresence>
            <motion.div 
                key={gateState}
                className="z-10 w-full"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5 }}
            >
                <div className="flex justify-center">
                    {renderContent()}
                </div>
            </motion.div>
        </AnimatePresence>
    </main>
  );
}

    