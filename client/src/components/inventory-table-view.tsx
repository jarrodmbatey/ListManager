import { useState, useEffect } from "react";
import { Block, Item, generateId } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Plus, Trash2, Printer, QrCode } from "lucide-react";
import { generateQRCodeDataUrl, generateInventoryNumber, printQRCodes } from "@/lib/qr-utils";
import { cn } from "@/lib/utils";

interface InventoryTableViewProps {
  block: Block;
  onBack: () => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
}

export function InventoryTableView({
  block,
  onBack,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onUpdateBlock,
}: InventoryTableViewProps) {
  const [newItemContent, setNewItemContent] = useState("");
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [qrPreview, setQrPreview] = useState<{ itemId: string; dataUrl: string } | null>(null);

  const handleAddItem = async () => {
    if (!newItemContent.trim()) return;

    const prefix = block.tableConfig?.qrPrefix || 'INV';
    const nextNumber = block.tableConfig?.nextInventoryNumber || 1;
    const inventoryNumber = generateInventoryNumber(prefix, nextNumber);
    const qrValue = inventoryNumber;

    try {
      const qrCodeDataUrl = await generateQRCodeDataUrl(qrValue);
      
      const newItem: Item = {
        id: generateId(),
        content: newItemContent.trim(),
        level: 0,
        sublists: [],
        metadata: {
          inventoryNumber,
          qrCodeValue: qrValue,
          qrCodeDataUrl,
        },
      };

      onUpdateBlock(block.id, {
        items: [...block.items, newItem],
        tableConfig: {
          ...block.tableConfig,
          nextInventoryNumber: nextNumber + 1,
        },
      });

      setNewItemContent("");
    } catch (error) {
      console.error('Failed to create inventory item:', error);
    }
  };

  const handlePrintSelected = () => {
    const itemsToPrint = block.items
      .filter(item => selectedItems.has(item.id))
      .filter(item => item.metadata.inventoryNumber && item.metadata.qrCodeDataUrl)
      .map(item => ({
        inventoryNumber: item.metadata.inventoryNumber!,
        qrCodeDataUrl: item.metadata.qrCodeDataUrl!,
        content: item.content,
      }));

    if (itemsToPrint.length > 0) {
      printQRCodes(itemsToPrint);
    }
  };

  const handlePrintAll = () => {
    const itemsToPrint = block.items
      .filter(item => item.metadata.inventoryNumber && item.metadata.qrCodeDataUrl)
      .map(item => ({
        inventoryNumber: item.metadata.inventoryNumber!,
        qrCodeDataUrl: item.metadata.qrCodeDataUrl!,
        content: item.content,
      }));

    if (itemsToPrint.length > 0) {
      printQRCodes(itemsToPrint);
    }
  };

  const toggleItemSelection = (itemId: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const selectAll = () => {
    if (selectedItems.size === block.items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(block.items.map(item => item.id)));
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
        <div className="flex items-center gap-2">
          {selectedItems.size > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handlePrintSelected}
              data-testid="button-print-selected"
            >
              <Printer className="w-4 h-4 mr-1" />
              Print ({selectedItems.size})
            </Button>
          )}
          <Button
            size="sm"
            variant="secondary"
            onClick={handlePrintAll}
            disabled={block.items.length === 0}
            data-testid="button-print-all"
          >
            <Printer className="w-4 h-4 mr-1" />
            Print All
          </Button>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse">
          <thead className="bg-muted sticky top-0">
            <tr>
              <th className="p-3 text-left w-10">
                <input
                  type="checkbox"
                  checked={selectedItems.size === block.items.length && block.items.length > 0}
                  onChange={selectAll}
                  className="rounded"
                  data-testid="checkbox-select-all"
                />
              </th>
              <th className="p-3 text-left text-sm font-medium">Inventory #</th>
              <th className="p-3 text-left text-sm font-medium">Description</th>
              <th className="p-3 text-center text-sm font-medium w-20">QR Code</th>
              <th className="p-3 text-center text-sm font-medium w-16">Actions</th>
            </tr>
          </thead>
          <tbody>
            {block.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted-foreground">
                  No inventory items yet. Add your first item below.
                </td>
              </tr>
            ) : (
              block.items.map((item) => (
                <tr
                  key={item.id}
                  className={cn(
                    "border-b hover-elevate",
                    selectedItems.has(item.id) && "bg-primary/5"
                  )}
                >
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedItems.has(item.id)}
                      onChange={() => toggleItemSelection(item.id)}
                      className="rounded"
                      data-testid={`checkbox-item-${item.id}`}
                    />
                  </td>
                  <td className="p-3 font-mono text-sm">
                    {item.metadata.inventoryNumber || '-'}
                  </td>
                  <td className="p-3">
                    <Input
                      value={item.content}
                      onChange={(e) => onUpdateItem(block.id, item.id, { content: e.target.value })}
                      className="border-0 bg-transparent p-0 h-auto focus-visible:ring-0"
                      data-testid={`input-item-${item.id}`}
                    />
                  </td>
                  <td className="p-3 text-center">
                    {item.metadata.qrCodeDataUrl ? (
                      <button
                        onClick={() => setQrPreview({
                          itemId: item.id,
                          dataUrl: item.metadata.qrCodeDataUrl!,
                        })}
                        className="inline-block hover-elevate rounded p-1"
                        data-testid={`qr-preview-${item.id}`}
                      >
                        <img
                          src={item.metadata.qrCodeDataUrl}
                          alt="QR Code"
                          className="w-10 h-10"
                        />
                      </button>
                    ) : (
                      <QrCode className="w-5 h-5 text-muted-foreground mx-auto" />
                    )}
                  </td>
                  <td className="p-3 text-center">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onDeleteItem(block.id, item.id)}
                      data-testid={`delete-item-${item.id}`}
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
            value={newItemContent}
            onChange={(e) => setNewItemContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
            placeholder="Add inventory item description..."
            className="flex-1"
            data-testid="input-new-inventory-item"
          />
          <Button onClick={handleAddItem} data-testid="button-add-inventory-item">
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </div>
      </div>

      {qrPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center"
          onClick={() => setQrPreview(null)}
        >
          <div
            className="bg-card rounded-lg p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={qrPreview.dataUrl}
              alt="QR Code Preview"
              className="w-64 h-64"
            />
            <p className="text-center mt-4 font-mono text-sm">
              {block.items.find(i => i.id === qrPreview.itemId)?.metadata.inventoryNumber}
            </p>
            <Button
              className="w-full mt-4"
              onClick={() => {
                const item = block.items.find(i => i.id === qrPreview.itemId);
                if (item && item.metadata.inventoryNumber && item.metadata.qrCodeDataUrl) {
                  printQRCodes([{
                    inventoryNumber: item.metadata.inventoryNumber,
                    qrCodeDataUrl: item.metadata.qrCodeDataUrl,
                    content: item.content,
                  }]);
                }
              }}
              data-testid="button-print-single"
            >
              <Printer className="w-4 h-4 mr-1" />
              Print This QR Code
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
