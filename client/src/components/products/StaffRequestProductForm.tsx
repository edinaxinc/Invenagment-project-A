import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

const requestFormSchema = z.object({
  productName: z.string().min(1, "Product name is required"),
  description: z.string().optional(),
  reason: z.string().optional(),
  storeName: z.string().optional(),
  storeAddress: z.string().optional(),
  purchaseLink: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  imageUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
});

type RequestFormData = z.infer<typeof requestFormSchema>;

export function StaffRequestProductForm() {
  const { toast } = useToast();
  const { user } = useAuth();

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestFormSchema),
    defaultValues: {
      productName: "",
      description: "",
      reason: "",
      storeName: "",
      storeAddress: "",
      purchaseLink: "",
      imageUrl: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: RequestFormData) =>
      apiRequest("POST", "/api/product-requests", {
        ...data,
        requestedById: user?.id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/product-requests"] });
      toast({ title: "Request submitted successfully" });
      form.reset();
    },
    onError: () => {
      toast({ title: "Failed to submit request", variant: "destructive" });
    },
  });

  const onSubmit = (data: RequestFormData) => {
    createMutation.mutate(data);
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Request a New Product</CardTitle>
        <CardDescription>
          Can not find what you need? Submit a request for a new product to be added to the catalog.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="productName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Name *</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Name of the product you need" data-testid="input-request-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Describe the product" data-testid="input-request-description" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Why do you need this product?</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Explain why this product is needed" data-testid="input-request-reason" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="storeName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Store Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Home Depot, Lowe's" data-testid="input-request-store" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="storeAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Store Address</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Store location" data-testid="input-request-store-address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="purchaseLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purchase Link</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://..." data-testid="input-request-link" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Product Image URL</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://..." data-testid="input-request-image" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full gap-2"
              disabled={createMutation.isPending}
              data-testid="button-submit-request"
            >
              <Send className="h-4 w-4" />
              Submit Request
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
