import { useState, useMemo } from "react";
import { Block } from "@shared/schema";
import { searchBlocksAndItems } from "@/lib/storage";
import { Search, X, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface SearchViewProps {
  blocks: Block[];
  onOpenBlock: (block: Block) => void;
  onNavigateToItem: (blockId: string, itemId: string) => void;
}

export function SearchView({ blocks, onOpenBlock, onNavigateToItem }: SearchViewProps) {
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchBlocksAndItems(blocks, query.trim());
  }, [blocks, query]);

  const groupedResults = useMemo(() => {
    const groups: Record<string, typeof results> = {};
    for (const result of results) {
      if (!groups[result.blockId]) {
        groups[result.blockId] = [];
      }
      groups[result.blockId].push(result);
    }
    return groups;
  }, [results]);

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="sticky top-0 z-10 bg-background p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lists and items..."
            className="pl-10 pr-10 rounded-full"
            autoFocus
            data-testid="input-search"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover-elevate"
              data-testid="button-clear-search"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-20">
        {!query.trim() ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Search your lists</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Find items across all your lists by typing in the search box above
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No results found</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Try a different search term or create a new list
            </p>
          </div>
        ) : (
          <div className="space-y-4 p-4" data-testid="search-results">
            <p className="text-sm text-muted-foreground">
              {results.length} {results.length === 1 ? 'result' : 'results'} found
            </p>
            {Object.entries(groupedResults).map(([blockId, blockResults]) => {
              const block = blocks.find((b) => b.id === blockId);
              if (!block) return null;

              return (
                <div key={blockId} className="space-y-1">
                  <button
                    onClick={() => onOpenBlock(block)}
                    className="flex items-center gap-2 text-sm font-medium hover-elevate rounded-md px-2 py-1 -mx-2 w-full text-left"
                    data-testid={`search-block-${blockId}`}
                  >
                    <div
                      className="w-3 h-3 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: block.borderColor }}
                    />
                    {highlightMatch(block.title, query)}
                  </button>
                  <div className="space-y-1 pl-5">
                    {blockResults
                      .filter((r) => r.itemId)
                      .map((result) => (
                        <button
                          key={result.itemId}
                          onClick={() =>
                            onNavigateToItem(result.blockId, result.itemId!)
                          }
                          className="flex items-center gap-2 w-full text-left p-2 rounded-md hover-elevate group"
                          data-testid={`search-item-${result.itemId}`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm truncate">
                              {highlightMatch(result.content, query)}
                            </p>
                            {result.path.length > 1 && (
                              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                                {result.path.slice(1).map((segment, i) => (
                                  <span key={i} className="flex items-center">
                                    {i > 0 && <ChevronRight className="w-3 h-3 mx-0.5" />}
                                    <span className="truncate max-w-24">{segment}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 flex-shrink-0" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
