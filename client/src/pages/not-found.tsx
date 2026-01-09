import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6">
          <div className="flex mb-4 gap-3 items-center">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <h1 className="text-xl font-bold">404 Page Not Found</h1>
              <p className="text-sm text-muted-foreground">
                The page you're looking for doesn't exist.
              </p>
            </div>
          </div>

          <Link href="/">
            <Button className="w-full mt-4" data-testid="button-go-lists">
              <Home className="w-4 h-4 mr-2" />
              Go to Lists
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
