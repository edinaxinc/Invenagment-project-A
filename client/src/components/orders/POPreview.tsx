import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "./StatusBadge";
import { format } from "date-fns";
import { FileText, Send, Download, Save, Loader2, Building2, Mail, Package, Truck } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PurchaseOrderWithRelations, OrderItemWithRelations } from "@shared/models/orders";
import type { Property } from "@shared/models/properties";

interface POPreviewProps {
  purchaseOrder: PurchaseOrderWithRelations | null;
  orderItems: OrderItemWithRelations[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function POPreview({ purchaseOrder, orderItems, open, onOpenChange }: POPreviewProps) {
  const { toast } = useToast();
  const [shippingAddress, setShippingAddress] = useState(purchaseOrder?.shippingAddress || "");
  const [vendorNotes, setVendorNotes] = useState(purchaseOrder?.vendorNotes || "");
  const [ccEmails, setCcEmails] = useState(purchaseOrder?.ccEmails || "");
  const [bccEmails, setBccEmails] = useState(purchaseOrder?.bccEmails || "");
  const [trackingNumber, setTrackingNumber] = useState(purchaseOrder?.trackingNumber || "");
  const [carrier, setCarrier] = useState(purchaseOrder?.carrier || "");

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
  });

  const updatePOMutation = useMutation({
    mutationFn: async (data: Partial<PurchaseOrderWithRelations>) => {
      return apiRequest("PATCH", `/api/purchase-orders/${purchaseOrder?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({
        title: "PO Updated",
        description: "Purchase order has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update purchase order.",
        variant: "destructive",
      });
    },
  });

  const sendPOMutation = useMutation({
    mutationFn: async () => {
      await updatePOMutation.mutateAsync({
        shippingAddress,
        vendorNotes,
        ccEmails,
        bccEmails,
      });
      return apiRequest("POST", `/api/purchase-orders/${purchaseOrder?.id}/status`, { status: "sent" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      onOpenChange(false);
      toast({
        title: "PO Sent",
        description: "Purchase order has been sent to the vendor.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send purchase order.",
        variant: "destructive",
      });
    },
  });

  const updateTrackingMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("PATCH", `/api/purchase-orders/${purchaseOrder?.id}`, {
        trackingNumber,
        carrier,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      toast({
        title: "Tracking Updated",
        description: "Tracking information has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update tracking information.",
        variant: "destructive",
      });
    },
  });

  if (!purchaseOrder) return null;

  const vendorItems = orderItems.filter(item => item.vendorId === purchaseOrder.vendorId);
  const totalAmount = vendorItems.reduce((sum, item) => {
    const price = parseFloat(item.unitPrice);
    return sum + price * item.quantity;
  }, 0);

  const property = properties.find(p => p.id === purchaseOrder.order?.propertyId);

  const handleSaveDraft = () => {
    updatePOMutation.mutate({
      shippingAddress,
      vendorNotes,
      ccEmails,
      bccEmails,
    });
  };

  const handleDownloadPDF = () => {
    toast({
      title: "Coming Soon",
      description: "PDF download functionality will be available soon.",
    });
  };

  const handleSendPO = () => {
    sendPOMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {purchaseOrder.poNumber}
              </DialogTitle>
              <DialogDescription className="mt-1">
                Purchase Order for {purchaseOrder.vendor?.name}
              </DialogDescription>
            </div>
            <StatusBadge status={purchaseOrder.status} type="po" />
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-6 pb-4">
            <Card>
              <CardContent className="pt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Vendor</p>
                    <p className="font-medium">{purchaseOrder.vendor?.name}</p>
                    {purchaseOrder.vendor?.salesRepEmail && (
                      <p className="text-sm text-muted-foreground">{purchaseOrder.vendor.salesRepEmail}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Property</p>
                    <p className="font-medium">{property?.name || "N/A"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Created</p>
                    <p className="text-sm">
                      {purchaseOrder.createdAt ? format(new Date(purchaseOrder.createdAt), "MMM d, yyyy h:mm a") : "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Total Amount</p>
                    <p className="text-lg font-semibold">${totalAmount.toFixed(2)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Separator />

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Package className="h-4 w-4" />
                Order Items
              </h3>
              
              <div className="border rounded-lg divide-y">
                {vendorItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded bg-muted flex items-center justify-center flex-shrink-0">
                        {item.product?.images && Array.isArray(item.product.images) && item.product.images.length > 0 ? (
                          <img
                            src={item.product.images[0] as string}
                            alt={item.product.name}
                            className="w-full h-full object-cover rounded"
                          />
                        ) : (
                          <Package className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{item.product?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          SKU: {item.productVariant?.sku || item.product?.sku || "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-sm">${(parseFloat(item.unitPrice) * item.quantity).toFixed(2)}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.quantity} x ${parseFloat(item.unitPrice).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Shipping Details
              </h3>
              
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="shipping-address">Shipping Address</Label>
                  <Textarea
                    id="shipping-address"
                    placeholder="Enter shipping address..."
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    data-testid="input-po-shipping-address"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="vendor-notes">Notes to Vendor</Label>
                  <Textarea
                    id="vendor-notes"
                    placeholder="Add any special instructions for the vendor..."
                    value={vendorNotes}
                    onChange={(e) => setVendorNotes(e.target.value)}
                    data-testid="input-po-vendor-notes"
                  />
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Recipients
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cc-emails">CC Emails</Label>
                  <Input
                    id="cc-emails"
                    placeholder="email1@example.com, email2@example.com"
                    value={ccEmails}
                    onChange={(e) => setCcEmails(e.target.value)}
                    data-testid="input-po-cc-emails"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bcc-emails">BCC Emails</Label>
                  <Input
                    id="bcc-emails"
                    placeholder="email@example.com"
                    value={bccEmails}
                    onChange={(e) => setBccEmails(e.target.value)}
                    data-testid="input-po-bcc-emails"
                  />
                </div>
              </div>
            </div>

            {["sent", "confirmed", "shipped", "delivered"].includes(purchaseOrder.status) && (
              <>
                <Separator />

                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Truck className="h-4 w-4" />
                    Tracking Information
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="tracking-number">Tracking Number</Label>
                      <Input
                        id="tracking-number"
                        placeholder="Enter tracking number"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        data-testid="input-po-tracking-number"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="carrier">Carrier</Label>
                      <Input
                        id="carrier"
                        placeholder="e.g. UPS, FedEx, USPS"
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        data-testid="input-po-carrier"
                      />
                    </div>
                  </div>
                  
                  <Button
                    variant="outline"
                    onClick={() => updateTrackingMutation.mutate()}
                    disabled={updateTrackingMutation.isPending}
                    data-testid="button-update-tracking"
                  >
                    {updateTrackingMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Update Tracking
                  </Button>
                </div>
              </>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="outline"
            onClick={handleSaveDraft}
            disabled={updatePOMutation.isPending}
            data-testid="button-save-po-draft"
          >
            {updatePOMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            <Save className="h-4 w-4 mr-2" />
            Save Draft
          </Button>
          <Button
            variant="outline"
            onClick={handleDownloadPDF}
            data-testid="button-download-po-pdf"
          >
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          {purchaseOrder.status === "draft" && (
            <Button
              onClick={handleSendPO}
              disabled={sendPOMutation.isPending}
              data-testid="button-send-po"
            >
              {sendPOMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              <Send className="h-4 w-4 mr-2" />
              Send PO
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
