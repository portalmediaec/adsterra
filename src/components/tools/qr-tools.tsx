"use client";

import * as React from "react";
import { QrCode, ScanLine } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QrGenerator } from "@/components/tools/qr-generator";
import { QrReader } from "@/components/tools/qr-reader";

export function QrTools() {
  return (
    <Tabs defaultValue="generate" className="w-full">
      <TabsList className="grid w-full max-w-md grid-cols-2">
        <TabsTrigger value="generate" className="gap-1.5">
          <QrCode className="h-4 w-4" /> Generator
        </TabsTrigger>
        <TabsTrigger value="scan" className="gap-1.5">
          <ScanLine className="h-4 w-4" /> Reader
        </TabsTrigger>
      </TabsList>
      <TabsContent value="generate" className="mt-4">
        <QrGenerator />
      </TabsContent>
      <TabsContent value="scan" className="mt-4">
        <QrReader />
      </TabsContent>
    </Tabs>
  );
}
