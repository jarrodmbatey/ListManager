import { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  List,
  Clock,
  MapPin,
  Edit2,
  Trash2,
  Key,
  Copy,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  User,
  Loader2,
  Home,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string | null;
  timezone: string;
  notes: string | null;
  location: string | null;
  allDay: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiToken {
  id: string;
  name: string;
  token?: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface AuthUser {
  id: string;
  username: string;
}

type ViewMode = "month" | "agenda";

export default function CalendarPage() {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  
  const [isTokenDialogOpen, setIsTokenDialogOpen] = useState(false);
  const [tokens, setTokens] = useState<ApiToken[]>([]);
  const [newTokenName, setNewTokenName] = useState("");
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [showToken, setShowToken] = useState(false);
  
  const [eventForm, setEventForm] = useState({
    title: "",
    start: "",
    end: "",
    notes: "",
    location: "",
    allDay: false,
  });

  const checkAuth = useCallback(async () => {
    try {
      const response = await fetch("/api/ui/auth/me", { credentials: "include" });
      const data = await response.json();
      setCurrentUser(data.user);
    } catch (error) {
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const fetchEvents = useCallback(async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 2, 0);
      
      const response = await fetch(
        `/api/ui/events?start=${startDate.toISOString()}&end=${endDate.toISOString()}`,
        { credentials: "include" }
      );
      
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      } else if (response.status === 401) {
        setCurrentUser(null);
      }
    } catch (error) {
      console.error("Failed to fetch events:", error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, currentDate]);

  const fetchTokens = async () => {
    try {
      const response = await fetch("/api/ui/tokens", { credentials: "include" });
      
      if (response.ok) {
        const data = await response.json();
        setTokens(data);
      }
    } catch (error) {
      console.error("Failed to fetch tokens:", error);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchEvents();
    }
  }, [currentUser, fetchEvents]);

  const handleAuth = async () => {
    const endpoint = isRegisterMode ? "/api/ui/auth/register" : "/api/ui/auth/login";
    
    setAuthSubmitting(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: authUsername, password: authPassword }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        if (isRegisterMode) {
          toast({ title: "Account created", description: "Please sign in with your credentials" });
          setIsRegisterMode(false);
        } else {
          setCurrentUser(data.user);
          setIsAuthDialogOpen(false);
          toast({ title: "Signed in successfully" });
        }
      } else {
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Authentication failed", variant: "destructive" });
    } finally {
      setAuthSubmitting(false);
      setAuthUsername("");
      setAuthPassword("");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/ui/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
    setCurrentUser(null);
    setEvents([]);
    toast({ title: "Signed out" });
  };

  const createToken = async () => {
    if (!newTokenName.trim()) return;
    
    try {
      const response = await fetch("/api/ui/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newTokenName }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setGeneratedToken(data.token);
        setNewTokenName("");
        fetchTokens();
        toast({ title: "API token created" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to create token", variant: "destructive" });
    }
  };

  const deleteToken = async (id: string) => {
    try {
      const response = await fetch(`/api/ui/tokens/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      
      if (response.ok) {
        fetchTokens();
        toast({ title: "Token revoked" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete token", variant: "destructive" });
    }
  };

  const openCreateDialog = (date?: Date) => {
    setSelectedEvent(null);
    setIsEditMode(false);
    const defaultDate = date || new Date();
    const dateStr = defaultDate.toISOString().slice(0, 16);
    setEventForm({
      title: "",
      start: dateStr,
      end: "",
      notes: "",
      location: "",
      allDay: false,
    });
    setIsEventDialogOpen(true);
  };

  const openEditDialog = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setIsEditMode(true);
    setEventForm({
      title: event.title,
      start: event.start.slice(0, 16),
      end: event.end?.slice(0, 16) || "",
      notes: event.notes || "",
      location: event.location || "",
      allDay: event.allDay,
    });
    setIsEventDialogOpen(true);
  };

  const saveEvent = async () => {
    if (!eventForm.title.trim() || !eventForm.start) return;
    
    const payload = {
      title: eventForm.title,
      start: new Date(eventForm.start).toISOString(),
      end: eventForm.end ? new Date(eventForm.end).toISOString() : undefined,
      notes: eventForm.notes || undefined,
      location: eventForm.location || undefined,
      allDay: eventForm.allDay,
    };
    
    try {
      const url = isEditMode && selectedEvent ? `/api/ui/events/${selectedEvent.id}` : "/api/ui/events";
      const method = isEditMode ? "PATCH" : "POST";
      
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      
      if (response.ok) {
        setIsEventDialogOpen(false);
        fetchEvents();
        toast({ title: isEditMode ? "Event updated" : "Event created" });
      } else {
        const data = await response.json();
        toast({ title: "Error", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save event", variant: "destructive" });
    }
  };

  const deleteEvent = async () => {
    if (!selectedEvent) return;
    
    try {
      const response = await fetch(`/api/ui/events/${selectedEvent.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      
      if (response.ok) {
        setIsEventDialogOpen(false);
        fetchEvents();
        toast({ title: "Event deleted" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete event", variant: "destructive" });
    }
  };

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysCount = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay();
    
    const days: (Date | null)[] = [];
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysCount; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  }, [currentDate]);

  const getEventsForDate = (date: Date) => {
    return events.filter((event) => {
      const eventDate = new Date(event.start);
      return (
        eventDate.getFullYear() === date.getFullYear() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getDate() === date.getDate()
      );
    });
  };

  const monthName = currentDate.toLocaleString("default", { month: "long", year: "numeric" });

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const today = () => setCurrentDate(new Date());

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Calendar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Sign in to access your calendar.
            </p>
            <Button onClick={() => setIsAuthDialogOpen(true)} className="w-full" data-testid="button-login">
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Button>
            <Link href="/" className="block">
              <Button variant="ghost" className="w-full" data-testid="button-back-lists">
                <Home className="h-4 w-4 mr-2" />
                Back to Lists
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Dialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{isRegisterMode ? "Create Account" : "Sign In"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={authUsername}
                  onChange={(e) => setAuthUsername(e.target.value)}
                  data-testid="input-username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAuth()}
                  data-testid="input-password"
                />
              </div>
            </div>
            <DialogFooter className="flex-col gap-2 sm:flex-row">
              <Button variant="ghost" onClick={() => setIsRegisterMode(!isRegisterMode)} data-testid="button-toggle-auth-mode">
                {isRegisterMode ? "Already have an account?" : "Create new account"}
              </Button>
              <Button onClick={handleAuth} disabled={authSubmitting} data-testid="button-submit-auth">
                {authSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {isRegisterMode ? "Register" : "Sign In"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-lists">
                <Home className="h-4 w-4" />
              </Button>
            </Link>
            <CalendarIcon className="h-5 w-5 text-primary" />
            <h1 className="font-semibold">Calendar</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => { fetchTokens(); setIsTokenDialogOpen(true); }} data-testid="button-manage-tokens">
              <Key className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-logout">
              <LogOut className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">{currentUser?.username}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" onClick={prevMonth} data-testid="button-prev-month">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={today} data-testid="button-today">
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={nextMonth} data-testid="button-next-month">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="ml-2 font-medium text-lg">{monthName}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "month" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("month")}
              data-testid="button-view-month"
            >
              <CalendarIcon className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "agenda" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("agenda")}
              data-testid="button-view-agenda"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button onClick={() => openCreateDialog()} data-testid="button-create-event">
              <Plus className="h-4 w-4 mr-1" />
              Event
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : viewMode === "month" ? (
          <Card>
            <CardContent className="p-0">
              <div className="grid grid-cols-7 border-b">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="p-2 text-center text-xs font-medium text-muted-foreground border-r last:border-r-0">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {daysInMonth.map((day, idx) => {
                  const dayEvents = day ? getEventsForDate(day) : [];
                  const isToday = day && day.toDateString() === new Date().toDateString();
                  
                  return (
                    <div
                      key={idx}
                      className={`min-h-24 border-r border-b last:border-r-0 p-1 ${!day ? "bg-muted/30" : "hover-elevate cursor-pointer"}`}
                      onClick={() => day && openCreateDialog(day)}
                      data-testid={day ? `cell-day-${day.getDate()}` : undefined}
                    >
                      {day && (
                        <>
                          <div className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${isToday ? "bg-primary text-primary-foreground" : ""}`}>
                            {day.getDate()}
                          </div>
                          <div className="space-y-0.5">
                            {dayEvents.slice(0, 3).map((event) => (
                              <div
                                key={event.id}
                                className="text-xs p-0.5 px-1 bg-primary/20 text-primary rounded truncate hover:bg-primary/30"
                                onClick={(e) => { e.stopPropagation(); openEditDialog(event); }}
                                data-testid={`event-${event.id}`}
                              >
                                {event.title}
                              </div>
                            ))}
                            {dayEvents.length > 3 && (
                              <div className="text-xs text-muted-foreground px-1">
                                +{dayEvents.length - 3} more
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {events.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No events this month
                </CardContent>
              </Card>
            ) : (
              events.map((event) => (
                <Card key={event.id} className="hover-elevate cursor-pointer" onClick={() => openEditDialog(event)} data-testid={`agenda-event-${event.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate">{event.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(event.start).toLocaleString()}
                          </span>
                          {event.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {event.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openEditDialog(event); }}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Edit Event" : "Create Event"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="event-title">Title</Label>
              <Input
                id="event-title"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                placeholder="Event title"
                data-testid="input-event-title"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="event-start">Start</Label>
                <Input
                  id="event-start"
                  type="datetime-local"
                  value={eventForm.start}
                  onChange={(e) => setEventForm({ ...eventForm, start: e.target.value })}
                  data-testid="input-event-start"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="event-end">End</Label>
                <Input
                  id="event-end"
                  type="datetime-local"
                  value={eventForm.end}
                  onChange={(e) => setEventForm({ ...eventForm, end: e.target.value })}
                  data-testid="input-event-end"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-location">Location</Label>
              <Input
                id="event-location"
                value={eventForm.location}
                onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                placeholder="Optional location"
                data-testid="input-event-location"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-notes">Notes</Label>
              <Textarea
                id="event-notes"
                value={eventForm.notes}
                onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })}
                placeholder="Optional notes"
                data-testid="input-event-notes"
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="event-allday"
                checked={eventForm.allDay}
                onCheckedChange={(checked) => setEventForm({ ...eventForm, allDay: checked })}
                data-testid="switch-event-allday"
              />
              <Label htmlFor="event-allday">All-day event</Label>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            {isEditMode && (
              <Button variant="destructive" onClick={deleteEvent} data-testid="button-delete-event">
                <Trash2 className="h-4 w-4 mr-1" />
                Delete
              </Button>
            )}
            <Button onClick={saveEvent} data-testid="button-save-event">
              {isEditMode ? "Save Changes" : "Create Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isTokenDialogOpen} onOpenChange={(open) => { setIsTokenDialogOpen(open); if (!open) setGeneratedToken(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              API Tokens for External Tools
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Create API tokens to allow external tools like ChatGPT to access your calendar.
              These tokens are only needed for external integrations, not for using this app.
            </p>
            
            {generatedToken && (
              <div className="p-3 bg-accent rounded-md space-y-2">
                <p className="text-sm font-medium">New token created - copy it now:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-background p-2 rounded overflow-x-auto">
                    {showToken ? generatedToken : "••••••••••••••••"}
                  </code>
                  <Button variant="ghost" size="icon" onClick={() => setShowToken(!showToken)}>
                    {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => { navigator.clipboard.writeText(generatedToken); toast({ title: "Copied to clipboard" }); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">This token will not be shown again.</p>
              </div>
            )}
            
            <div className="flex gap-2">
              <Input
                placeholder="Token name (e.g., ChatGPT)"
                value={newTokenName}
                onChange={(e) => setNewTokenName(e.target.value)}
                data-testid="input-token-name"
              />
              <Button onClick={createToken} disabled={!newTokenName.trim()} data-testid="button-create-token">
                <Plus className="h-4 w-4 mr-1" />
                Create
              </Button>
            </div>
            
            {tokens.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium">Existing Tokens</h4>
                {tokens.map((token) => (
                  <div key={token.id} className="flex items-center justify-between p-2 bg-muted rounded-md">
                    <div>
                      <p className="font-medium text-sm">{token.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Created {new Date(token.createdAt).toLocaleDateString()}
                        {token.lastUsedAt && ` • Last used ${new Date(token.lastUsedAt).toLocaleDateString()}`}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => deleteToken(token.id)} data-testid={`button-delete-token-${token.id}`}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
