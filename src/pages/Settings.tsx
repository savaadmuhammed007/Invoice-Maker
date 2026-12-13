import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Building,
  Upload,
  Loader2,
  Save,
  User,
  Mail,
  Lock,
  Receipt,
  MapPin,
  Trash2,
  ShieldCheck,
  Sparkles,
  Palette,
} from 'lucide-react';
import { CurrencySelector } from '@/components/CurrencySelector';
import { TemplateGallery } from '@/components/TemplateGallery';
import { useInvoiceTemplate } from '@/hooks/useInvoiceTemplate';
import { getCurrencySymbol } from '@/lib/constants';
import { toast } from 'sonner';

export default function Settings() {
  const navigate = useNavigate();
  const { user, loading: authLoading, updateEmail, updatePassword, updateDisplayName } = useAuth();
  const { company, isLoading, createCompany, updateCompany, uploadLogo } = useCompany();
  const { templateId, colorThemeId, setTemplate, setColorTheme } = useInvoiceTemplate();

  // User profile state
  const [displayName, setDisplayName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Company form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [taxId, setTaxId] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [defaultTaxRate, setDefaultTaxRate] = useState(0);
  const [invoiceNumberPrefix, setInvoiceNumberPrefix] = useState('INV');
  const [invoiceNumberStart, setInvoiceNumberStart] = useState(1);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('company');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      const metaName =
        (user.user_metadata?.display_name as string | undefined) ||
        (user.user_metadata?.full_name as string | undefined) ||
        '';
      setDisplayName(metaName);
      setNewEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (company) {
      setName(company.name || '');
      setEmail(company.email || '');
      setPhone(company.phone || '');
      setAddress(company.address || '');
      setCity(company.city || '');
      setCountry(company.country || '');
      setPostalCode(company.postal_code || '');
      setTaxId(company.tax_id || '');
      setDefaultCurrency(company.default_currency || 'USD');
      setDefaultTaxRate(Number(company.default_tax_rate) || 0);
      setInvoiceNumberPrefix(company.invoice_number_prefix || 'INV');
      setInvoiceNumberStart(Number(company.invoice_number_start) || 1);
      setLogoUrl(company.logo_url);
    }
  }, [company]);

  const hasUnsavedCompanyChanges = useMemo(() => {
    if (!company) return Boolean(name.trim() || email || phone || address || logoUrl);
    return (
      name !== (company.name || '') ||
      email !== (company.email || '') ||
      phone !== (company.phone || '') ||
      address !== (company.address || '') ||
      city !== (company.city || '') ||
      country !== (company.country || '') ||
      postalCode !== (company.postal_code || '') ||
      taxId !== (company.tax_id || '') ||
      defaultCurrency !== (company.default_currency || 'USD') ||
      defaultTaxRate !== (Number(company.default_tax_rate) || 0) ||
      invoiceNumberPrefix !== (company.invoice_number_prefix || 'INV') ||
      invoiceNumberStart !== (Number(company.invoice_number_start) || 1) ||
      logoUrl !== company.logo_url
    );
  }, [
    company,
    name,
    email,
    phone,
    address,
    city,
    country,
    postalCode,
    taxId,
    defaultCurrency,
    defaultTaxRate,
    invoiceNumberPrefix,
    invoiceNumberStart,
    logoUrl,
  ]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const url = await uploadLogo(file);
      if (url) {
        setLogoUrl(url);
        toast.success('Logo uploaded!');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveCompany = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!name.trim()) {
      toast.error('Company name is required');
      setActiveTab('company');
      return;
    }

    setSaving(true);
    try {
      const companyData = {
        name: name.trim(),
        email: email || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
        country: country || null,
        postal_code: postalCode || null,
        tax_id: taxId || null,
        default_currency: defaultCurrency,
        default_tax_rate: defaultTaxRate,
        invoice_number_prefix: invoiceNumberPrefix || 'INV',
        invoice_number_start: invoiceNumberStart || 1,
        logo_url: logoUrl,
      };

      if (company) {
        await updateCompany.mutateAsync(companyData);
      } else {
        await createCompany.mutateAsync(companyData);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateDisplayName = async () => {
    if (!displayName.trim()) {
      toast.error('Display name cannot be empty');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await updateDisplayName(displayName.trim());
      if (error) {
        toast.error('Failed to update name: ' + error.message);
      } else {
        toast.success('Display name updated!');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!newEmail.trim()) {
      toast.error('Email cannot be empty');
      return;
    }
    setSavingEmail(true);
    try {
      const { error } = await updateEmail(newEmail.trim());
      if (error) {
        toast.error('Failed to update email: ' + error.message);
      } else {
        toast.success('Confirmation email sent! Check your inbox to verify.');
      }
    } finally {
      setSavingEmail(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await updatePassword(newPassword);
      if (error) {
        toast.error('Failed to update password: ' + error.message);
      } else {
        toast.success('Password updated successfully!');
        setNewPassword('');
        setConfirmPassword('');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6 max-w-6xl">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-10 w-80" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-[460px] lg:col-span-2" />
            <Skeleton className="h-[320px]" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const nextInvoicePreview = `${invoiceNumberPrefix || 'INV'}-${String(invoiceNumberStart || 1).padStart(4, '0')}`;
  const currencySymbol = getCurrencySymbol(defaultCurrency);
  const locationLine = [city, country, postalCode].filter(Boolean).join(', ');

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-6xl animate-fade-in">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground">Settings</h1>
              {hasUnsavedCompanyChanges && activeTab !== 'account' && activeTab !== 'templates' && (
                <Badge variant="secondary" className="text-xs font-medium">
                  Unsaved changes
                </Badge>
              )}
            </div>
            <p className="text-muted-foreground">
              {company
                ? 'Customize your company profile, templates, billing defaults, and account security.'
                : 'Set up your company profile to start creating invoices and quotations.'}
            </p>
          </div>

          {activeTab !== 'account' && activeTab !== 'templates' && (
            <Button
              type="button"
              onClick={() => handleSaveCompany()}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {company ? 'Save Changes' : 'Create Company Profile'}
                </>
              )}
            </Button>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 sm:grid-cols-4 h-auto">
            <TabsTrigger value="company" className="gap-2">
              <Building className="h-4 w-4" />
              <span>Company</span>
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-2">
              <Palette className="h-4 w-4" />
              <span>Templates</span>
            </TabsTrigger>
            <TabsTrigger value="billing" className="gap-2">
              <Receipt className="h-4 w-4" />
              <span>Billing Defaults</span>
            </TabsTrigger>
            <TabsTrigger value="account" className="gap-2">
              <User className="h-4 w-4" />
              <span>Account</span>
            </TabsTrigger>
          </TabsList>

          {/* Company Profile Tab */}
          <TabsContent value="company" className="mt-0">
            <form onSubmit={handleSaveCompany} className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {/* Brand & Logo Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2.5 text-lg">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      Brand Identity
                    </CardTitle>
                    <CardDescription>
                      Your logo and legal identity displayed on invoices and quotations.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-xl border border-border bg-muted/30">
                      <Avatar className="h-20 w-20 rounded-xl border border-border shrink-0">
                        <AvatarImage src={logoUrl || undefined} className="object-cover" />
                        <AvatarFallback className="rounded-xl bg-primary/10 text-primary text-2xl font-bold">
                          {name.charAt(0).toUpperCase() || <Building className="h-8 w-8" />}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Label htmlFor="logo" className="cursor-pointer">
                            <span className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 gap-2 transition-colors">
                              {uploading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Upload className="h-4 w-4" />
                              )}
                              {uploading ? 'Uploading...' : logoUrl ? 'Change Logo' : 'Upload Logo'}
                            </span>
                          </Label>
                          {logoUrl && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setLogoUrl(null)}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                              Remove
                            </Button>
                          )}
                        </div>
                        <Input
                          id="logo"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleLogoUpload}
                          disabled={uploading}
                        />
                        <p className="text-xs text-muted-foreground">
                          Recommended: Square PNG or JPG, up to 5MB.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Company Name *</Label>
                        <Input
                          id="name"
                          placeholder="Your Company Name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="taxId">Tax ID / GST / VAT Number</Label>
                        <Input
                          id="taxId"
                          placeholder="e.g., GST123456789"
                          value={taxId}
                          onChange={(e) => setTaxId(e.target.value)}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Contact & Address Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2.5 text-lg">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <MapPin className="h-4 w-4" />
                      </span>
                      Contact &amp; Address
                    </CardTitle>
                    <CardDescription>
                      How clients can reach your business.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="email">Business Email</Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="hello@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          placeholder="+1 234 567 890"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Street Address</Label>
                      <Input
                        id="address"
                        placeholder="123 Main Street"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          placeholder="New York"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country">Country</Label>
                        <Input
                          id="country"
                          placeholder="USA"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="postalCode">Postal Code</Label>
                        <Input
                          id="postalCode"
                          placeholder="10001"
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Live Summary Sidebar */}
              <div className="space-y-4 lg:sticky lg:top-20 h-fit">
                <Card className="border-primary/20 bg-gradient-to-b from-card to-muted/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Profile Preview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 rounded-lg border border-border">
                        <AvatarImage src={logoUrl || undefined} className="object-cover" />
                        <AvatarFallback className="rounded-lg bg-primary text-primary-foreground font-semibold">
                          {name.charAt(0).toUpperCase() || <Building className="h-5 w-5" />}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {name || 'Your Company Name'}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {email || 'No email set'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-muted-foreground border-t border-border pt-3">
                      {phone && <p>{phone}</p>}
                      {address && <p>{address}</p>}
                      {locationLine && <p>{locationLine}</p>}
                      {taxId && <p className="text-foreground font-medium">Tax ID: {taxId}</p>}
                      {!phone && !address && !locationLine && !taxId && (
                        <p className="italic">Add address and tax details to preview them here.</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                      <div className="rounded-md bg-background/80 border border-border p-2">
                        <span className="text-muted-foreground block">Currency</span>
                        <span className="font-semibold text-foreground">
                          {currencySymbol} {defaultCurrency}
                        </span>
                      </div>
                      <div className="rounded-md bg-background/80 border border-border p-2">
                        <span className="text-muted-foreground block">Next Invoice</span>
                        <span className="font-semibold text-foreground font-mono">
                          {nextInvoicePreview}
                        </span>
                      </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={saving}>
                      {saving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          {company ? 'Save Changes' : 'Create Company Profile'}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </form>
          </TabsContent>

          {/* Templates Tab */}
          <TabsContent value="templates" className="mt-0">
            <TemplateGallery
              selectedTemplateId={templateId}
              onSelectTemplate={(nextId) => {
                setTemplate(nextId);
              }}
              selectedColorThemeId={colorThemeId}
              onSelectColorTheme={(nextColorId) => {
                setColorTheme(nextColorId);
              }}
              company={
                company
                  ? {
                      ...company,
                      name: name || company.name,
                      email: email || company.email,
                      phone: phone || company.phone,
                      address: address || company.address,
                      city: city || company.city,
                      country: country || company.country,
                      postal_code: postalCode || company.postal_code,
                      tax_id: taxId || company.tax_id,
                    }
                  : null
              }
              currency={defaultCurrency}
            />
          </TabsContent>

          {/* Billing Defaults Tab */}
          <TabsContent value="billing" className="mt-0">
            <form onSubmit={handleSaveCompany} className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Currency &amp; Tax</CardTitle>
                    <CardDescription>
                      Applied automatically whenever you create a new invoice or quotation.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="currency">Default Currency</Label>
                        <CurrencySelector
                          id="currency"
                          value={defaultCurrency}
                          onValueChange={setDefaultCurrency}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="taxRate">Default Tax Rate (%)</Label>
                        <Input
                          id="taxRate"
                          type="number"
                          min={0}
                          max={100}
                          step={0.1}
                          value={defaultTaxRate}
                          onChange={(e) => setDefaultTaxRate(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Document Numbering</CardTitle>
                    <CardDescription>
                      Configure how invoice numbers are automatically generated.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="invoicePrefix">Invoice Number Prefix</Label>
                        <Input
                          id="invoicePrefix"
                          placeholder="INV"
                          value={invoiceNumberPrefix}
                          onChange={(e) => setInvoiceNumberPrefix(e.target.value.toUpperCase())}
                          maxLength={10}
                        />
                        <p className="text-xs text-muted-foreground">e.g., INV, BILL, OR</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="invoiceStart">Starting Number</Label>
                        <Input
                          id="invoiceStart"
                          type="number"
                          min={1}
                          value={invoiceNumberStart}
                          onChange={(e) =>
                            setInvoiceNumberStart(Math.max(1, Number(e.target.value)))
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          Next invoice: <span className="font-mono font-medium">{nextInvoicePreview}</span>
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-4 lg:sticky lg:top-20 h-fit">
                <Card className="border-primary/20 bg-gradient-to-b from-card to-muted/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Defaults Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Default Currency</span>
                        <span className="font-medium">
                          {currencySymbol} ({defaultCurrency})
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Default Tax Rate</span>
                        <span className="font-medium">{defaultTaxRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Next Invoice #</span>
                        <span className="font-mono font-medium">{nextInvoicePreview}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Quotation Prefix</span>
                        <span className="font-mono font-medium">QUO-0001</span>
                      </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={saving}>
                      {saving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          {company ? 'Save Changes' : 'Create Company Profile'}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </form>
          </TabsContent>

          {/* Account & Security Tab */}
          <TabsContent value="account" className="mt-0">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2.5 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <User className="h-4 w-4" />
                    </span>
                    Profile Information
                  </CardTitle>
                  <CardDescription>
                    Manage your personal display name and login email.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">Display Name</Label>
                    <div className="flex gap-2">
                      <Input
                        id="displayName"
                        placeholder="Your name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        onClick={handleUpdateDisplayName}
                        disabled={savingProfile}
                      >
                        {savingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Save'
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-border pt-4">
                    <Label htmlFor="userEmail" className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      Email Address
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="userEmail"
                        type="email"
                        placeholder="new@email.com"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        onClick={handleUpdateEmail}
                        disabled={savingEmail || newEmail === user?.email}
                      >
                        {savingEmail ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Update'
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Changing your email sends a confirmation link to the new address.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2.5 text-lg">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    Security &amp; Password
                  </CardTitle>
                  <CardDescription>
                    Update your password. Must be at least 6 characters.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                      New Password
                    </Label>
                    <Input
                      id="newPassword"
                      type="password"
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    {confirmPassword && newPassword !== confirmPassword && (
                      <p className="text-xs text-destructive">Passwords do not match.</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    onClick={handleUpdatePassword}
                    disabled={savingPassword || !newPassword}
                  >
                    {savingPassword ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      'Update Password'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
