import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useState } from "react"

export function TokenConverterCard() {
  const [inputToken, setInputToken] = useState("")
  const [outputToken, setOutputToken] = useState("")

  const handleCalculate = () => {
    // Placeholder logic
    setOutputToken((parseFloat(inputToken) * 2).toString())
  }

  return (
    <Card className="w-full max-w-md mx-auto shadow-lg border border-muted">
      <CardHeader>
        <CardTitle className="text-xl">Token Converter</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            Input Token
          </label>
          <Input
            type="number"
            placeholder="Enter amount"
            value={inputToken}
            onChange={(e) => setInputToken(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            Output Token
          </label>
          <Input
            type="text"
            value={outputToken}
            readOnly
            placeholder="Result"
          />
        </div>
      </CardContent>

      <CardFooter>
        <Button className="w-full" onClick={handleCalculate}>
          Calculate
        </Button>
      </CardFooter>
    </Card>
  )
}
