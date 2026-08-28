import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  Send,
  CheckCircle2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import type { School as SchoolType } from '@/types/database'

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  subject: z.string().min(3, 'Subject must be at least 3 characters'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
})

type ContactFormData = z.infer<typeof contactSchema>

const officeHours = [
  { day: 'Monday – Friday', time: '8:00 AM – 4:00 PM' },
  { day: 'Saturday', time: '9:00 AM – 1:00 PM' },
  { day: 'Sunday', time: 'Closed' },
]

export default function ContactPage() {
  const { school } = useOutletContext<{ school: SchoolType | null }>()
  const [submitted, setSubmitted] = useState(false)

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '' },
  })

  const onSubmit = (_data: ContactFormData) => {
    // MVP: just show success message (no backend)
    setSubmitted(true)
    form.reset()
  }

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 py-20">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-10 -right-10 w-64 h-64 bg-white/5 rounded-full" />
          <div className="absolute bottom-0 left-8 w-48 h-48 bg-blue-500/20 rounded-full" />
        </div>
        <div className="relative container mx-auto px-4 text-center text-white">
          <Badge className="mb-4 bg-white/20 text-white border-white/30">Reach Out</Badge>
          <h1 className="text-4xl md:text-5xl font-extrabold mb-3">Contact Us</h1>
          <p className="text-blue-100 text-lg max-w-xl mx-auto">
            We'd love to hear from you. Reach out to us for admissions, queries, or any assistance.
          </p>
        </div>
      </section>

      {/* Contact Info + Form */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto">

            {/* Contact details column */}
            <div className="space-y-6">
              <div>
                <Badge className="mb-3 bg-blue-100 text-blue-700 border-0">Contact Details</Badge>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Get In Touch</h2>
                <p className="text-gray-500 text-sm">
                  Our team is available during office hours to assist you with all your queries.
                </p>
              </div>

              {/* Address */}
              {school?.address && (
                <div className="flex items-start gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="w-11 h-11 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm mb-1">Address</p>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {school.address}
                      {school.city && `, ${school.city}`}
                      {school.state && `, ${school.state}`}
                      {school.postal_code && ` – ${school.postal_code}`}
                      {school.country && `, ${school.country}`}
                    </p>
                  </div>
                </div>
              )}

              {/* Phone */}
              {school?.phone && (
                <div className="flex items-start gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="w-11 h-11 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm mb-1">Phone</p>
                    <a href={`tel:${school.phone}`} className="text-blue-600 hover:underline text-sm">
                      {school.phone}
                    </a>
                  </div>
                </div>
              )}

              {/* Email */}
              {school?.email && (
                <div className="flex items-start gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="w-11 h-11 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Mail className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm mb-1">Email</p>
                    <a href={`mailto:${school.email}`} className="text-blue-600 hover:underline text-sm">
                      {school.email}
                    </a>
                  </div>
                </div>
              )}

              {/* Website */}
              {school?.website && (
                <div className="flex items-start gap-4 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                  <div className="w-11 h-11 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                    <Globe className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm mb-1">Website</p>
                    <a
                      href={school.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      {school.website}
                    </a>
                  </div>
                </div>
              )}

              {!school && (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 text-gray-400 text-sm text-center">
                  Contact information will appear once a school is loaded.
                </div>
              )}

              {/* Office Hours */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="h-4 w-4 text-blue-600" />
                  <p className="font-semibold text-gray-900 text-sm">Office Hours</p>
                </div>
                <div className="space-y-2">
                  {officeHours.map((o) => (
                    <div key={o.day} className="flex justify-between text-sm">
                      <span className="text-gray-600">{o.day}</span>
                      <span className={o.day === 'Sunday' ? 'text-red-500 font-medium' : 'text-gray-900 font-medium'}>
                        {o.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Map placeholder */}
              <div className="rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center h-48 overflow-hidden">
                <div className="text-center text-gray-400">
                  <MapPin className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm font-medium">Map Placeholder</p>
                  <p className="text-xs">Google Maps integration coming soon</p>
                </div>
              </div>
            </div>

            {/* Contact form column */}
            <div>
              <Badge className="mb-3 bg-indigo-100 text-indigo-700 border-0">Send Message</Badge>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Drop Us a Line</h2>

              {submitted ? (
                <div className="bg-green-50 border border-green-200 rounded-2xl p-10 text-center">
                  <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Message Sent!</h3>
                  <p className="text-gray-600 text-sm mb-6">
                    Thank you for reaching out. Our team will get back to you within 1-2 business days.
                  </p>
                  <Button
                    variant="outline"
                    className="border-green-600 text-green-700 hover:bg-green-50"
                    onClick={() => setSubmitted(false)}
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <Card className="border border-gray-100 shadow-sm">
                  <CardContent className="p-6">
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                        <div className="grid sm:grid-cols-2 gap-5">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Your Name <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <Input placeholder="Full name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email Address <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="you@example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="subject"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Subject <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input placeholder="e.g. Admission Enquiry" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="message"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Message <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Textarea
                                  placeholder="Write your message here..."
                                  rows={5}
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold" size="lg">
                          <Send className="mr-2 h-4 w-4" />
                          Send Message
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
