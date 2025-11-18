import { useNavigate, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { CheckCircle2, Download, ArrowRight, Receipt } from "lucide-react"
import { api } from "@/lib/api"
import type { Transaction } from "@/types"

export default function CheckoutSuccessPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const transactionId = searchParams.get("transaction")

  // Fetch transaction details
  const { data: transaction, isLoading } = useQuery({
    queryKey: ["transaction", transactionId],
    queryFn: () => api.get<Transaction>(`/transactions/${transactionId}`),
    enabled: !!transactionId,
  })

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="max-w-2xl w-full space-y-6 animate-fade-in-up">
        {/* Success Header */}
        <Card className="border-success/20 bg-success/5">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="rounded-full bg-success/10 p-4">
                  <CheckCircle2 className="h-12 w-12 text-success" />
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold">Payment Successful!</h1>
                <p className="text-secondary mt-2">
                  Your subscription has been activated successfully.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transaction Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              Transaction Details
            </CardTitle>
            <CardDescription>Your purchase confirmation and receipt</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : transaction ? (
              <div className="space-y-6">
                {/* Transaction Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-sm text-secondary mb-1">Transaction ID</p>
                    <p className="font-mono text-sm font-medium">{transaction.id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-1">Status</p>
                    <Badge
                      variant={
                        transaction.status === "succeeded"
                          ? "default"
                          : transaction.status === "pending"
                          ? "outline"
                          : "destructive"
                      }
                    >
                      {transaction.status.toUpperCase()}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-1">Plan</p>
                    <p className="font-medium">{transaction.plan_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-secondary mb-1">Date</p>
                    <p className="font-medium">{formatDate(transaction.created_at)}</p>
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-secondary">Subtotal</span>
                    <span className="font-medium">
                      {formatPrice(
                        transaction.amount + (transaction.discount_amount || 0),
                        transaction.currency
                      )}
                    </span>
                  </div>
                  {transaction.discount_amount && transaction.discount_amount > 0 && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-secondary">
                        Discount {transaction.promo_code && `(${transaction.promo_code})`}
                      </span>
                      <span className="text-success font-medium">
                        -{formatPrice(transaction.discount_amount, transaction.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t font-bold text-lg">
                    <span>Total</span>
                    <span>{formatPrice(transaction.amount, transaction.currency)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  {transaction.invoice_url && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => window.open(transaction.invoice_url, "_blank")}
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download Invoice
                    </Button>
                  )}
                  <Button
                    className="flex-1"
                    onClick={() => navigate("/dashboard")}
                  >
                    Go to Dashboard
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-secondary">
                <p>Transaction details not found</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => navigate("/dashboard")}
                >
                  Go to Dashboard
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card>
          <CardHeader>
            <CardTitle>What's Next?</CardTitle>
            <CardDescription>Get started with your new subscription</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-primary/10 p-2 mt-0.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Access Your Library</p>
                  <p className="text-sm text-secondary">
                    Start exploring your content library and training reels
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-primary/10 p-2 mt-0.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Invite Your Team</p>
                  <p className="text-sm text-secondary">
                    Add team members and assign roles in your organization settings
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-primary/10 p-2 mt-0.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Upload Content</p>
                  <p className="text-sm text-secondary">
                    Create and upload your first training reel to get started
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
