import { useState, useCallback, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Upload, Download, FileText, AlertTriangle, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Category, Vendor, ProductWithRelations } from "@shared/models/products";

interface ImportCSVModalProps {
  open: boolean;
  onClose: () => void;
}

interface ParsedProduct {
  name: string;
  sku: string;
  description: string;
  categoryName: string;
  vendorName: string;
  basePrice: string;
  accessType: string;
  isDuplicate?: boolean;
  error?: string;
  vendorId?: number;
  categoryId?: number;
}

const TEMPLATE_HEADERS = ["Name", "SKU", "Description", "Category", "Vendor", "Price", "Access Type"];

export function ImportCSVModal({ open, onClose }: ImportCSVModalProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedData, setParsedData] = useState<ParsedProduct[]>([]);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [step, setStep] = useState<"upload" | "preview">("upload");

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const { data: products = [] } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products"],
  });

  const importMutation = useMutation({
    mutationFn: async (productsToImport: ParsedProduct[]) => {
      const results = await Promise.allSettled(
        productsToImport.map((p) =>
          apiRequest("POST", "/api/products", {
            name: p.name,
            sku: p.sku,
            description: p.description || null,
            categoryId: p.categoryId || null,
            vendorId: p.vendorId,
            basePrice: p.basePrice,
            accessType: p.accessType || "general",
          })
        )
      );
      const successCount = results.filter((r) => r.status === "fulfilled").length;
      const failCount = results.filter((r) => r.status === "rejected").length;
      return { successCount, failCount };
    },
    onSuccess: ({ successCount, failCount }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: `Import complete`,
        description: `${successCount} products imported${failCount > 0 ? `, ${failCount} failed` : ""}`,
      });
      handleClose();
    },
    onError: () => {
      toast({ title: "Import failed", variant: "destructive" });
    },
  });

  const handleClose = () => {
    setParsedData([]);
    setStep("upload");
    onClose();
  };

  const downloadTemplate = () => {
    const csvContent = [
      TEMPLATE_HEADERS.join(","),
      '"Example Product","SKU-001","Product description","Flooring","Home Depot","29.99","general"',
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const parseCSV = useCallback(
    (csvText: string): ParsedProduct[] => {
      const lines = csvText.split("\n").filter((line) => line.trim());
      if (lines.length < 2) return [];

      const existingSkus = new Set(products.map((p) => p.sku.toLowerCase()));
      const vendorMap = new Map(vendors.map((v) => [v.name.toLowerCase(), v.id]));
      const categoryMap = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

      return lines.slice(1).map((line) => {
        const values: string[] = [];
        let current = "";
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === "," && !inQuotes) {
            values.push(current.trim());
            current = "";
          } else {
            current += char;
          }
        }
        values.push(current.trim());

        const [name, sku, description, categoryName, vendorName, basePrice, accessType] = values;

        const vendorId = vendorMap.get(vendorName?.toLowerCase() || "");
        const categoryId = categoryMap.get(categoryName?.toLowerCase() || "");
        const isDuplicate = existingSkus.has(sku?.toLowerCase() || "");

        let error: string | undefined;
        if (!name) error = "Name is required";
        else if (!sku) error = "SKU is required";
        else if (!vendorName) error = "Vendor is required";
        else if (!vendorId) error = `Vendor "${vendorName}" not found`;
        else if (!basePrice || isNaN(parseFloat(basePrice))) error = "Valid price required";

        return {
          name: name || "",
          sku: sku || "",
          description: description || "",
          categoryName: categoryName || "",
          vendorName: vendorName || "",
          basePrice: basePrice || "0",
          accessType: accessType || "general",
          isDuplicate,
          error,
          vendorId,
          categoryId,
        };
      });
    },
    [products, vendors, categories]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      setParsedData(parsed);
      setStep("preview");
    };
    reader.readAsText(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImport = () => {
    let productsToImport = parsedData.filter((p) => !p.error);
    if (skipDuplicates) {
      productsToImport = productsToImport.filter((p) => !p.isDuplicate);
    }
    if (productsToImport.length === 0) {
      toast({ title: "No valid products to import", variant: "destructive" });
      return;
    }
    importMutation.mutate(productsToImport);
  };

  const validCount = parsedData.filter((p) => !p.error && (!skipDuplicates || !p.isDuplicate)).length;
  const duplicateCount = parsedData.filter((p) => p.isDuplicate).length;
  const errorCount = parsedData.filter((p) => p.error).length;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Import Products from CSV</DialogTitle>
          <DialogDescription>
            {step === "upload"
              ? "Upload a CSV file to import products. Download the template for the correct format."
              : `Preview ${parsedData.length} products before importing`}
          </DialogDescription>
        </DialogHeader>

        {step === "upload" ? (
          <div className="space-y-6 py-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-4">
                Drag and drop your CSV file here, or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                data-testid="input-csv-file"
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                data-testid="button-select-csv"
              >
                <FileText className="h-4 w-4 mr-2" />
                Select CSV File
              </Button>
            </div>

            <div className="flex items-center justify-center gap-4">
              <Button variant="ghost" onClick={downloadTemplate} data-testid="button-download-template">
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            </div>

            <div className="bg-muted p-4 rounded-md">
              <h4 className="font-medium text-sm mb-2">CSV Format Requirements</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>- First row must be headers: {TEMPLATE_HEADERS.join(", ")}</li>
                <li>- Name, SKU, Vendor, and Price are required</li>
                <li>- Vendor must match an existing vendor name</li>
                <li>- Access Type: general, property_specific, or unit_specific</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="flex-1 space-y-4 overflow-hidden">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {validCount} valid
                </Badge>
                {duplicateCount > 0 && (
                  <Badge variant="outline" className="gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    {duplicateCount} duplicates
                  </Badge>
                )}
                {errorCount > 0 && (
                  <Badge variant="destructive" className="gap-1">
                    <X className="h-3 w-3" />
                    {errorCount} errors
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="skip-duplicates"
                  checked={skipDuplicates}
                  onCheckedChange={(c) => setSkipDuplicates(!!c)}
                  data-testid="checkbox-skip-duplicates"
                />
                <Label htmlFor="skip-duplicates" className="text-sm">
                  Skip duplicates (by SKU)
                </Label>
              </div>
            </div>

            <ScrollArea className="h-[400px] border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Access</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.map((row, index) => (
                    <TableRow
                      key={index}
                      className={
                        row.error
                          ? "bg-destructive/10"
                          : row.isDuplicate
                          ? "bg-yellow-500/10"
                          : ""
                      }
                      data-testid={`row-import-preview-${index}`}
                    >
                      <TableCell>
                        {row.error ? (
                          <Badge variant="destructive" className="text-xs">
                            {row.error}
                          </Badge>
                        ) : row.isDuplicate ? (
                          <Badge variant="outline" className="text-xs">
                            Duplicate
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">
                            Ready
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell>{row.sku}</TableCell>
                      <TableCell>{row.categoryName || "-"}</TableCell>
                      <TableCell>{row.vendorName}</TableCell>
                      <TableCell>${parseFloat(row.basePrice || "0").toFixed(2)}</TableCell>
                      <TableCell>{row.accessType}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        )}

        <DialogFooter className="mt-4">
          {step === "preview" && (
            <Button variant="outline" onClick={() => setStep("upload")} data-testid="button-back-upload">
              Back
            </Button>
          )}
          <Button variant="outline" onClick={handleClose} data-testid="button-cancel-import">
            Cancel
          </Button>
          {step === "preview" && (
            <Button
              onClick={handleImport}
              disabled={validCount === 0 || importMutation.isPending}
              data-testid="button-confirm-import"
            >
              {importMutation.isPending ? "Importing..." : `Import ${validCount} Products`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
