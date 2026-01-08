import { useState } from "react";
import { Block, Item, generateId } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Plus, Trash2, ExternalLink, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface HyperlinksTableViewProps {
  block: Block;
  onBack: () => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
}

export function HyperlinksTableView({
  block,
  onBack,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onUpdateBlock,
}: HyperlinksTableViewProps) {
  const [newUrl, setNewUrl] = useState("");

  const handleAddLink = () => {
    if (!newUrl.trim()) return;

    let url = newUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    const newItem: Item = {
      id: generateId(),
      content: url,
      level: 0,
      sublists: [],
      metadata: {
        url: url,
        aiSummary: undefined,
        aiSummaryStatus: 'pending',
      },
    };

    onUpdateBlock(block.id, {
      items: [...block.items, newItem],
    });

    setNewUrl("");
  };

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const getStatusBadge = (status?: 'pending' | 'ready' | 'error') => {
    switch (status) {
      case 'ready':
        return (
          <span className="inline-flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
            <Sparkles className="w-3 h-3" />
            AI Generated
          </span>
        );
      case 'error':
        return (
          <span className="text-xs text-destructive">Failed to generate</span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin" />
            Pending AI analysis
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      <header
        className="sticky top-0 z-10 flex items-center gap-3 px-4 py-3"
        style={{ backgroundColor: block.borderColor }}
      >
        <Button
          size="icon"
          variant="ghost"
          className="text-white hover:bg-white/20"
          onClick={onBack}
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-lg font-semibold text-white truncate flex-1">
          {block.title}
        </h1>
      </header>

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted sticky top-0">
            <tr>
              <th className="p-3 text-left text-sm font-medium">Link</th>
              <th className="p-3 text-left text-sm font-medium">AI Summary</th>
              <th className="p-3 text-center text-sm font-medium w-16">Actions</th>
            </tr>
          </thead>
          <tbody>
            {block.items.length === 0 ? (
              <tr>
                <td colSpan={3} className="p-8 text-center text-muted-foreground">
                  No links yet. Add your first link below.
                </td>
              </tr>
            ) : (
              block.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b hover-elevate"
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={item.metadata.url || item.content}
                        onChange={(e) => {
                          const newUrl = e.target.value;
                          onUpdateItem(block.id, item.id, {
                            content: newUrl,
                            metadata: {
                              ...item.metadata,
                              url: newUrl,
                              aiSummary: undefined,
                              aiSummaryStatus: 'pending',
                            },
                          });
                        }}
                        className="border-0 bg-transparent p-0 h-auto focus-visible:ring-0 text-primary underline"
                        data-testid={`input-url-${item.id}`}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => openLink(item.metadata.url || item.content)}
                        data-testid={`open-link-${item.id}`}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                  <td className="p-3">
                    {item.metadata.aiSummary ? (
                      <p className="text-sm">{item.metadata.aiSummary}</p>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {getStatusBadge(item.metadata.aiSummaryStatus)}
                        <p className="text-xs text-muted-foreground italic">
                          AI integration coming soon
                        </p>
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteItem(block.id, item.id)}
                      data-testid={`delete-link-${item.id}`}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="sticky bottom-0 border-t bg-card p-3">
        <div className="flex gap-2">
          <Input
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
            placeholder="Enter URL (e.g., https://example.com)"
            className="flex-1"
            data-testid="input-new-link"
          />
          <Button onClick={handleAddLink} data-testid="button-add-link">
            <Plus className="w-4 h-4 mr-1" />
            Add Link
          </Button>
        </div>
      </div>
    </div>
  );
}
