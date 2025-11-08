import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Edit3, Share2, BarChart2, LogIn } from 'lucide-react';
// Image import removed as the local header is gone

export default function HomePage() {
  const features = [
    {
      icon: <Edit3 className="h-8 w-8 text-primary" />,
      title: 'Custom Form Builder',
      description: 'Administrators can easily create and customize forms with various field types.',
    },
    {
      icon: <Share2 className="h-8 w-8 text-primary" />,
      title: 'Shareable Links',
      description: 'Generate unique links to share forms via email or social media.',
    },
    {
      icon: <CheckCircle className="h-8 w-8 text-primary" />,
      title: 'Easy Data Collection',
      description: 'Authorised Users/Labs can login and fill out forms seamlessly on any device.',
    },
    {
      icon: <BarChart2 className="h-8 w-8 text-primary" />,
      title: 'Data Visualization',
      description: 'Export and analyze submitted data with intuitive charts and graphs.',
    },
  ];

  return (
    <div className="flex flex-col bg-gradient-to-br from-background to-secondary/30"> {/* min-h-screen removed */}
      {/* Custom header section removed, global header will be used */}

      <div className="container mx-auto px-4 py-12 sm:py-16 lg:py-24"> {/* main tag changed to div */}
        <section className="text-center">
          <h1 className="font-headline text-4xl sm:text-5xl lg:text-6xl font-bold text-primary tracking-tight">
            Welcome to CSIR Data Collection Portal
          </h1>
          <p className="mt-4 text-lg sm:text-xl text-foreground/80 max-w-2xl mx-auto">
            The official data collection portal for the Council Of Scientific and Industrial Research.
            Streamline the data gathering processes in a fast and efficient way.
          </p>
          <div className="mt-10">
            <Button size="lg" asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link href="/auth/login">
                <LogIn className="mr-2 h-5 w-5" /> Get Started / Login
              </Link>
            </Button>
          </div>
        </section>

        <section className="mt-16 lg:mt-24">
          <h2 className="font-headline text-3xl font-semibold text-center text-primary mb-12">
            Key Features
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <Card key={feature.title} className="text-center shadow-lg hover:shadow-xl transition-shadow duration-300">
                <CardHeader>
                  <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-4">
                    {feature.icon}
                  </div>
                  <CardTitle className="font-headline text-xl text-primary">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>

      <footer className="py-8 text-center text-muted-foreground text-sm border-t">
        © {new Date().getFullYear()} Council Of Scientific and Industrial Research. An initiative of Joint Secretary(Admin) CSIR.
      </footer>
    </div>
  );
}
