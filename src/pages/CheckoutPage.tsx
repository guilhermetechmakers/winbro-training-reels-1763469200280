import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useQuery, useMutation } from "@tanstack/react-query"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  Check, 
  CreditCard, 
  Building2, 
  MapPin, 
  Tag,
  ArrowLeft,
  Loader2,
  Sparkles
} from "lucide-react"
import { checkoutApi } from "@/lib/api"
import type { PromoCodeValidation, BillingDetails } from "@/types"

// Form validation schema
const billingSchema = z.object({
  company_name: z.string().min(1, "Company name is required"),
  billing_address_line1: z.string().min(1, "Address is required"),
  billing_address_line2: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State/Province is required"),
  postal_code: z.string().min(1, "Postal code is required"),
  country: z.string().min(1, "Country is required"),
  tax_id: z.string().optional(),
})

type BillingForm = z.infer<typeof billingSchema>

interface InvoicePreview {
  subtotal: number
  discount: number
  total: number
  currency: string
}

export default function CheckoutPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialPlanId = searchParams.get("plan")
  
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(initialPlanId)
  const [promoCode, setPromoCode] = useState("")
  const [promoValidation, setPromoValidation] = useState<PromoCodeValidation | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [isValidatingPromo, setIsValidatingPromo] = useState(false)

  // Fetch plans
  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ["plans"],
    queryFn: () => checkoutApi.getPlans(),
  })

  // Fetch payment methods
  const { data: paymentMethods } = useQuery({
    queryKey: ["payment-methods"],
    queryFn: () => checkoutApi.getPaymentMethods(),
  })

  const selectedPlan = plans?.find(p => p.id === selectedPlanId)

  // Billing form
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<BillingForm>({
    resolver: zodResolver(billingSchema),
  })

  // Calculate invoice preview
  const calculateInvoice = (): InvoicePreview => {
    if (!selectedPlan) {
      return { subtotal: 0, discount: 0, total: 0, currency: "USD" }
    }

    const subtotal = selectedPlan.price
    let discount = 0

    if (promoValidation?.valid && promoValidation.discount_value) {
      if (promoValidation.discount_type === "percentage") {
        discount = (subtotal * promoValidation.discount_value) / 100
      } else {
        discount = promoValidation.discount_value
      }
    }

    const total = Math.max(0, subtotal - discount)

    return {
      subtotal,
      discount,
      total,
      currency: selectedPlan.currency,
    }
  }

  const invoice = calculateInvoice()

  // Validate promo code
  const validatePromoCode = async () => {
    if (!promoCode.trim()) {
      setPromoValidation(null)
      return
    }

    setIsValidatingPromo(true)
    try {
      const validation = await checkoutApi.validatePromoCode(promoCode)
      setPromoValidation(validation)
      if (validation.valid) {
        toast.success("Promo code applied successfully!")
      } else {
        toast.error(validation.message || "Invalid promo code")
      }
    } catch (error) {
      toast.error("Failed to validate promo code")
      setPromoValidation(null)
    } finally {
      setIsValidatingPromo(false)
    }
  }

  // Process checkout
  const checkoutMutation = useMutation({
    mutationFn: (data: { plan_id: string; billing_details: BillingDetails; promo_code?: string }) =>
      checkoutApi.processCheckout({
        ...data,
        terms_accepted: termsAccepted,
      }),
    onSuccess: (response) => {
      if (response.status === "succeeded") {
        navigate(`/checkout/success?transaction=${response.transaction_id}`)
      } else {
        toast.error(response.message || "Payment processing failed")
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to process checkout")
    },
  })

  const onSubmit = (billingData: BillingForm) => {
    if (!selectedPlanId) {
      toast.error("Please select a plan")
      return
    }

    if (!termsAccepted) {
      toast.error("Please accept the terms and conditions")
      return
    }

    checkoutMutation.mutate({
      plan_id: selectedPlanId,
      billing_details: billingData,
      promo_code: promoValidation?.valid ? promoCode : undefined,
    })
  }

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount)
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-6xl mx-auto space-y-6 animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="animate-fade-in"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Checkout</h1>
            <p className="text-secondary mt-1">Complete your subscription purchase</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content - Left Column (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Plan Selection */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Select Plan
                </CardTitle>
                <CardDescription>Choose the subscription plan that fits your needs</CardDescription>
              </CardHeader>
              <CardContent>
                {plansLoading ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[1, 2].map((i) => (
                      <Skeleton key={i} className="h-48" />
                    ))}
                  </div>
                ) : plans && plans.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {plans.map((plan) => (
                      <Card
                        key={plan.id}
                        className={`cursor-pointer transition-all duration-200 hover:shadow-card-hover ${
                          selectedPlanId === plan.id
                            ? "ring-2 ring-primary shadow-card-hover"
                            : ""
                        }`}
                        onClick={() => setSelectedPlanId(plan.id)}
                      >
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-lg">{plan.name}</CardTitle>
                              <div className="mt-2">
                                <span className="text-3xl font-bold">
                                  {formatPrice(plan.price, plan.currency)}
                                </span>
                                <span className="text-secondary text-sm ml-1">
                                  /{plan.interval}
                                </span>
                              </div>
                            </div>
                            {plan.is_popular && (
                              <Badge className="bg-primary text-primary-foreground">
                                Popular
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="mt-2">
                            {plan.description}
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2 text-sm">
                            {plan.features.slice(0, 4).map((feature, idx) => (
                              <li key={idx} className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-success flex-shrink-0" />
                                <span className="text-secondary">{feature}</span>
                              </li>
                            ))}
                          </ul>
                          {selectedPlanId === plan.id && (
                            <div className="mt-4 flex items-center gap-2 text-primary">
                              <Check className="h-5 w-5" />
                              <span className="font-medium">Selected</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-secondary">
                    <p>No plans available</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Billing Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  Billing Details
                </CardTitle>
                <CardDescription>Enter your company billing information</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="company_name">Company Name *</Label>
                      <Input
                        id="company_name"
                        placeholder="Acme Inc."
                        {...register("company_name")}
                      />
                      {errors.company_name && (
                        <p className="text-sm text-destructive">
                          {errors.company_name.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tax_id">Tax ID (Optional)</Label>
                      <Input
                        id="tax_id"
                        placeholder="123-456-7890"
                        {...register("tax_id")}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="billing_address_line1">Address Line 1 *</Label>
                    <Input
                      id="billing_address_line1"
                      placeholder="123 Main Street"
                      {...register("billing_address_line1")}
                    />
                    {errors.billing_address_line1 && (
                      <p className="text-sm text-destructive">
                        {errors.billing_address_line1.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="billing_address_line2">Address Line 2 (Optional)</Label>
                    <Input
                      id="billing_address_line2"
                      placeholder="Suite 100"
                      {...register("billing_address_line2")}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="city">City *</Label>
                      <Input id="city" placeholder="New York" {...register("city")} />
                      {errors.city && (
                        <p className="text-sm text-destructive">{errors.city.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">State/Province *</Label>
                      <Input id="state" placeholder="NY" {...register("state")} />
                      {errors.state && (
                        <p className="text-sm text-destructive">{errors.state.message}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="postal_code">Postal Code *</Label>
                      <Input
                        id="postal_code"
                        placeholder="10001"
                        {...register("postal_code")}
                      />
                      {errors.postal_code && (
                        <p className="text-sm text-destructive">
                          {errors.postal_code.message}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country *</Label>
                      <Select
                        value={watch("country") || ""}
                        onValueChange={(value) => setValue("country", value)}
                      >
                        <SelectTrigger id="country">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="US">United States</SelectItem>
                          <SelectItem value="CA">Canada</SelectItem>
                          <SelectItem value="GB">United Kingdom</SelectItem>
                          <SelectItem value="AU">Australia</SelectItem>
                          <SelectItem value="DE">Germany</SelectItem>
                          <SelectItem value="FR">France</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.country && (
                        <p className="text-sm text-destructive">{errors.country.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Payment Method Selection */}
                  <div className="space-y-2 pt-4">
                    <Label className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4" />
                      Payment Method
                    </Label>
                    {paymentMethods && paymentMethods.length > 0 ? (
                      <div className="space-y-2">
                        {paymentMethods.map((method) => (
                          <Card
                            key={method.id}
                            className="p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <CreditCard className="h-5 w-5 text-secondary" />
                                <div>
                                  <p className="font-medium">
                                    {method.card_brand.toUpperCase()} •••• {method.card_last4}
                                  </p>
                                  <p className="text-sm text-secondary">
                                    Expires {method.expiry_month}/{method.expiry_year}
                                  </p>
                                </div>
                              </div>
                              {method.is_default && (
                                <Badge variant="outline">Default</Badge>
                              )}
                            </div>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <Card className="p-6 border-dashed">
                        <div className="text-center space-y-2">
                          <CreditCard className="h-8 w-8 mx-auto text-secondary" />
                          <p className="text-sm text-secondary">
                            No saved payment methods. You'll be redirected to enter payment
                            details.
                          </p>
                        </div>
                      </Card>
                    )}
                  </div>

                  {/* Promo Code */}
                  <div className="space-y-2 pt-4">
                    <Label className="flex items-center gap-2">
                      <Tag className="h-4 w-4" />
                      Promo Code
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter promo code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        onBlur={validatePromoCode}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={validatePromoCode}
                        disabled={isValidatingPromo || !promoCode.trim()}
                      >
                        {isValidatingPromo ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </Button>
                    </div>
                    {promoValidation?.valid && (
                      <p className="text-sm text-success flex items-center gap-1">
                        <Check className="h-4 w-4" />
                        {promoValidation.discount_type === "percentage"
                          ? `${promoValidation.discount_value}% off applied`
                          : `${formatPrice(promoValidation.discount_value || 0, invoice.currency)} off applied`}
                      </p>
                    )}
                  </div>

                  {/* Terms and Conditions */}
                  <div className="flex items-start gap-3 pt-4">
                    <Checkbox
                      id="terms"
                      checked={termsAccepted}
                      onCheckedChange={(checked) => setTermsAccepted(checked === true)}
                    />
                    <Label
                      htmlFor="terms"
                      className="text-sm leading-relaxed cursor-pointer"
                    >
                      I agree to the{" "}
                      <a href="/terms" className="text-primary hover:underline">
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a href="/privacy" className="text-primary hover:underline">
                        Privacy Policy
                      </a>
                    </Label>
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={checkoutMutation.isPending || !selectedPlanId || !termsAccepted}
                  >
                    {checkoutMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="mr-2 h-4 w-4" />
                        Complete Purchase
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Invoice Preview - Right Column (1/3) */}
          <div className="lg:col-span-1">
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
                <CardDescription>Review your purchase details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedPlan ? (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{selectedPlan.name}</span>
                        <span className="font-medium">
                          {formatPrice(selectedPlan.price, selectedPlan.currency)}
                        </span>
                      </div>
                      <p className="text-sm text-secondary">
                        Billed {selectedPlan.interval === "month" ? "monthly" : "annually"}
                      </p>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-secondary">Subtotal</span>
                        <span>{formatPrice(invoice.subtotal, invoice.currency)}</span>
                      </div>
                      {promoValidation?.valid && invoice.discount > 0 && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-secondary">Discount</span>
                          <span className="text-success">
                            -{formatPrice(invoice.discount, invoice.currency)}
                          </span>
                        </div>
                      )}
                      <Separator />
                      <div className="flex items-center justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>{formatPrice(invoice.total, invoice.currency)}</span>
                      </div>
                    </div>

                    <div className="pt-4 space-y-2 text-xs text-secondary">
                      <p>• Secure payment processing</p>
                      <p>• Cancel anytime</p>
                      <p>• 30-day money-back guarantee</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-secondary">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Select a plan to see order summary</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
