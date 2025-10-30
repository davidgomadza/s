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
import { MarsGateLogo } from "@/components/icons/mars-gate-logo";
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
  | "LOGIN"
  | "LOCKED"
  | "ORIENTING"
  | "READY_FOR_KEY"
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
      case "READY_FOR_KEY":
        return "hsl(var(--accent))";
      default:
        return "hsl(var(--muted))";
    }
  }, [state]);

  return (
    <div className="relative w-64 h-64 md:w-96 md:h-96">
      <motion.div
        className={cn(
          "w-full h-full transition-transform duration-[3000ms] ease-in-out",
          isError && "animate-shake"
        )}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full"
          style={{ "--glow-color": glowColor } as React.CSSProperties}
        >
          <defs>
            <filter id="glow">
              <feDropShadow
                dx="0"
                dy="0"
                stdDeviation="3.5"
                floodColor="var(--glow-color)"
              />
            </filter>
          </defs>
          {/* Outer Ring */}
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="hsl(var(--border))"
            strokeWidth="2"
          />
          {/* Middle Ring */}
          <circle
            cx="100"
            cy="100"
            r="60"
            fill="none"
            stroke="hsl(var(--border))"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="4 4"
            className={cn(isSpinning && "animate-spin-slow")}
          />
          {/* Inner Core */}
          <circle
            cx="100"
            cy="100"
            r="40"
            fill="hsl(var(--background))"
            stroke="hsl(var(--foreground))"
            strokeWidth="2"
            className="transition-all"
            filter="url(#glow)"
          />
          {/* Artifact Vector */}
          <line
            x1="100"
            y1="60"
            x2="100"
            y2="10"
            stroke={isActive ? "hsl(var(--primary))" : "hsl(var(--accent))"}
            strokeWidth="3"
            strokeLinecap="round"
          />
           <circle cx="100" cy="10" r="4" fill={isActive ? "hsl(var(--primary))" : "hsl(var(--accent))"} />

          {/* Glyphs */}
          {[...Array(12)].map((_, i) => (
            <text
              key={i}
              x="100"
              y="22"
              fill="hsl(var(--muted-foreground))"
              fontSize="8"
              textAnchor="middle"
              transform={`rotate(${i * 30}, 100, 100)`}
              className="font-headline"
            >
              {String.fromCharCode(65 + i)}
            </text>
          ))}
        </svg>
      </motion.div>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {state === "LOCKED" && (
          <LockKeyhole className="w-16 h-16 text-muted-foreground" />
        )}
        {isError && <ShieldOff className="w-16 h-16 text-destructive" />}
        {isActive && <ShieldCheck className="w-16 h-16 text-primary" />}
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
  LOGIN: {
    icon: <User className="text-muted-foreground" />,
    title: "Awaiting Authentication",
    description: "Please provide credentials to access the Mars Gate control system.",
    colorClass: "text-muted-foreground",
  },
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
  ACTIVATING: {
    icon: <Loader className="animate-spin text-primary" />,
    title: "Activating Platform",
    description: "Verifying magnetic signature and intensifying central field.",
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
    description: "Incorrect key signature. Central field de-cohering. System shutdown.",
    colorClass: "text-destructive",
  },
};

const GateStatus = ({ state }: { state: GateState }) => {
  const { icon, title, description, colorClass } = statusInfo[state];
  return (
    <Card>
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
  const [gateState, setGateState] = useState<GateState>("LOGIN");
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
    const isDavid = username.toLowerCase() === "davidgomadza" && password === "d.gomadza.mars.key";
    const isAgt = password === "AGT_access_2024";

    if (isDavid || isAgt) {
      setUsername(isDavid ? "davidgomadza" : "AGT Operative");
      setGateState("LOCKED");
      toast({
        title: "Access Granted",
        description: `Welcome, ${isDavid ? "davidgomadza" : "AGT Operative"}.`,
      });
    } else {
      toast({
        variant: "destructive",
        title: "Access Denied",
        description: "Invalid credentials. This attempt has been logged.",
      });
      loginForm.reset();
    }
  };

  const onOrientationSubmit = (values: z.infer<typeof OrientationSchema>) => {
    setGateState("ORIENTING");
    const coordinateString = values.coordinates.replace("Gate ", "");
    // Use last 6 digits for rotation calculation for more variance
    const rotationSeed = parseInt(coordinateString.slice(-6), 10);
    const newRotation = isNaN(rotationSeed) ? 0 : rotationSeed % 360;

    setTimeout(() => {
      setGateRotation(newRotation);
      setTimeout(() => {
        setGateState("READY_FOR_KEY");
        toast({ title: "Orientation Set", description: `Gate aligned to ${newRotation.toFixed(2)} degrees.` });
      }, 3000); // Time for the rotation animation
    }, 500);
  };
  
  const onKeySubmit = (values: z.infer<typeof KeySchema>) => {
    setGateState("ACTIVATING");
    setTimeout(() => {
      if (values.magneticKey === CORRECT_MAG_KEY) {
        setGateState("ACTIVE");
        toast({ title: "Gate Activated", description: "Connection successful." });
      } else {
        setGateState("ERROR");
        toast({
          variant: "destructive",
          title: "Catastrophic Failure Prevented",
          description: "Incorrect key. Field has been de-cohered.",
        });
        setTimeout(() => {
           // Reset after error
          setGateState("LOCKED");
          orientationForm.reset();
          keyForm.reset();
        }, 5000);
      }
    }, 3000);
  };

  const handleLogout = () => {
    setGateState("LOGIN");
    setGateRotation(0);
    setUsername("");
    loginForm.reset();
    orientationForm.reset();
    keyForm.reset();
    toast({ title: "System Logged Out", description: "Securely disconnected from the gate network." });
  };
  
  if (gateState === "LOGIN") {
    return (
      <main className="flex items-center justify-center min-h-screen p-4 bg-background font-headline">
        <Card className="w-full max-w-md">
          <CardHeader className="items-center text-center">
            <MarsGateLogo className="w-16 h-16 mb-4 text-accent" />
            <CardTitle className="text-2xl font-bold font-headline tracking-wider">
              DAVIDGOMADZA MARS GATE
            </CardTitle>
            <CardDescription>Restricted Access Terminal</CardDescription>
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
                      <FormLabel>Access Key</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={loginForm.formState.isSubmitting}>
                  Authenticate <ArrowRight className="ml-2" />
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="p-4 flex justify-between items-center border-b">
        <div className="flex items-center gap-3">
          <MarsGateLogo className="w-8 h-8 text-accent" />
          <h1 className="text-xl font-bold font-headline tracking-wider">MARS GATE CONTROL</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">Operator: <span className="font-bold text-foreground">{username}</span></span>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
        </div>
      </header>

      <div className="grid md:grid-cols-3 gap-8 p-8">
        <div className="md:col-span-2 flex flex-col items-center justify-center space-y-8">
          <GateVisualization state={gateState} rotation={gateRotation} />
          <GateStatus state={gateState} />
        </div>

        <div className="md:col-span-1 space-y-8">
          <Card className={cn(gateState !== 'LOCKED' && 'opacity-50 pointer-events-none')}>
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

          <Card className={cn(gateState !== 'READY_FOR_KEY' && 'opacity-50 pointer-events-none')}>
            <CardHeader>
              <CardTitle>2. Activate Platform</CardTitle>
              <CardDescription>Insert magnetic key to engage the platform.</CardDescription>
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
                  <Button variant="primary" type="submit" className="w-full" disabled={gateState !== 'READY_FOR_KEY'}>
                    Activate
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
