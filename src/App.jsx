import { useState, useEffect } from 'react'
import seedDishes from './data/seedDishes'
import { supabase } from './lib/supabaseClient'


function formatPrice(price) {
  return `RM ${price.toFixed(2)}`
}

function App() {
  const [dishes, setDishes] = useState(seedDishes)

  const [form, setForm] = useState({
    name: '',
    price: '',
    category: '',
    description: '',
  })
  
  const [status, setStatus] = useState('')

  const [user, setUser] = useState(null)

  const [file, setFile] = useState(null)

  useEffect(() => {
    async function ensureSession() {
      const { data } =
        await supabase.auth.getSession()
      if (data.session) return setUser(data.session.user)

      const { data: anon, error } =
        await supabase.auth.signInAnonymously()
      if (!error) setUser(anon.user)
    }
    ensureSession()
  }, [])

  useEffect(() => {
    async function loadDishes() {
      const { data, error } = await supabase
        .from('dishes')
        .select()
        .order('id', { ascending: false })

      if (error) return setStatus('Could not load the menu.')
      setDishes(data)
    }

    loadDishes()
  }, [])

  

  function handleChange(event) {
    const { name, value } = event.target

    setForm({...form, [name]: value,})
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!form.name.trim() || !form.price) 
    {
      setStatus('Give the dish a name and price first.')
      return
    }

    if (!file || !user)
    {
      setStatus('Choose a photo and wait for your session to load.')
      return
    }

    const path = `${user.id}/${Date.now()}-${file.name}`

    const { error: uploadError } = await supabase.storage
      .from('dish-photos')
      .upload(path, file, { cacheControl: '0' })

    if (uploadError)
    {
      setStatus('Upload failed.')
      return
    }

    const { data: urlData } = supabase.storage
      .from('dish-photos')
      .getPublicUrl(path)

    const publicUrl = urlData.publicUrl

    const { data: savedDish, error: insertError } = await supabase
      .from('dishes')
      .insert({
        name: form.name.trim(),
        price: Number(form.price),
        category: form.category.trim() || 'Kitchen special',
        description: form.description.trim() || 'A new dish waiting for its first photo.',
        image_url: publicUrl,
        image_path: path,
      })
      .select()
      .single()

    if (insertError) {
      setStatus('The photo uploaded, but the dish was not saved.')
      return
    }

    setDishes([savedDish, ...dishes])
    setForm({ name: '', price: '', category: '', description: '' })
    setFile(null)
    setStatus(`${savedDish.name} is now on the menu.`)
  }

  async function handleReplacePhoto(dish, newFile) {
    if (!newFile) return
    if (!dish.image_path) return setStatus('Only dishes added with a photo can be replaced.')

    const { error } = await supabase.storage
      .from('dish-photos')
      .upload(dish.image_path, newFile, { cacheControl: '0', upsert: true })

    if (error) return setStatus('Could not replace the photo.')
    setStatus(`${dish.name} has a new photo. Hard refresh to see it.`)
  }

  async function handleDeleteDish(dish) {
    const { error: rowError } = await supabase
      .from('dishes').delete().eq('id', dish.id)

    if (rowError) return setStatus('Dish was not removed.')

    const { error: fileError } = await supabase.storage
      .from('dish-photos').remove([dish.image_path])

    setDishes(dishes.filter((item) => item.id !== dish.id))
    setStatus(fileError
      ? 'Dish removed. The photo needs cleanup.'
      : `${dish.name} was removed.`)
  }



  return (
    <main>
      <section className="intro" id="top" aria-labelledby="page-title">
        <div>
          <h1 id="page-title">Restomuch</h1>
          <p className="intro-copy">
            Tiny menu manager for a small restaurant with much appetite.
            Add a dish, check the price, then give every card its own photo in this chapter.
          </p>
        </div>

        <aside className="chapter-note" aria-label="Chapter 1 plan">
          <p>What you will add:</p>
          <ol>
            <li>A Supabase Storage bucket</li>
            <li>One photo for each dish</li>
            <li>Replace/edit and delete controls</li>
          </ol>
        </aside>
      </section>

      <section className="workspace" aria-label="Restomuch menu workspace">
        <section className="menu-section" aria-labelledby="menu-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Current menu</p>
              <h2 id="menu-title">{dishes.length} dishes much</h2>
            </div>
          </div>

          <div className="dish-grid">
            {dishes.map((dish) => (
              <article className="dish-card" key={dish.id}>
                {dish.image_url ? (
                  <img
                    src={dish.image_url}
                    alt={dish.name}
                  />
                ) : (
                  <div className="photo-space" role="img" aria-label={`No photo yet for ${dish.name}`}>
                    <span>No photo yet</span>
                    <b>{dish.name.slice(0, 1)}</b>
                  </div>
                )}

                <div className="dish-details">
                  <p>{dish.category}</p>
                  <h3>{dish.name}</h3>
                  <span>{formatPrice(dish.price)}</span>
                  <small>{dish.description}</small>
                </div>

                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    handleReplacePhoto(dish, event.target.files[0])}
                />
                <button type="button" onClick={() => handleDeleteDish(dish)}>
                  Remove dish
                </button>

              </article>
            ))}
          </div>
        </section>

        <aside className="form-section" aria-labelledby="form-title">
          <p className="eyebrow">Kitchen desk</p>
          <h2 id="form-title">Add a dish before service</h2>

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Dish name *</label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Example: Giant enemy crab"
            />

            <label htmlFor="price">Price in RM *</label>
            <input
              id="price"
              name="price"
              type="number"
              min="0"
              step="0.50"
              value={form.price}
              onChange={handleChange}
              placeholder="14.00"
            />

            <label htmlFor="category">Menu section</label>
            <input
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="Example: Desert (not dessert)"
            />

            <label htmlFor="description">Short description</label>
            <textarea
              id="description"
              name="description"
              rows="3"
              value={form.description}
              onChange={handleChange}
              placeholder="Tell the customer what makes it much good."
            />

            <label htmlFor="description">Put the delicious image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(event) =>
                setFile(event.target.files[0])}
            />


            <button type="submit">Put it on the menu</button>
            <p className="form-status" aria-live="polite">{status}</p>
          </form>
        </aside>
      </section>

      <footer>
        <p>Restomuch much menu. Now you make it look better.</p>
      </footer>
    </main>
  )
}

export default App
